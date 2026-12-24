/*
 * DATABASE BISNIS SMK PINTAR - CLIENT
 * Data dikirim ke Cloudflare Pages Function /api/submit.
 * URL Google Apps Script disimpan aman sebagai environment variable
 * APPS_SCRIPT_URL di Cloudflare Pages, bukan di file browser.
 */
const WHATSAPP_NUMBER = "6285124161218";

const form = document.getElementById("businessForm");
const fileInput = document.getElementById("businessImage");
const previewWrap = document.getElementById("previewWrap");
const imagePreview = document.getElementById("imagePreview");
const fileName = document.getElementById("fileName");
const statusMessage = document.getElementById("statusMessage");
const submitBtn = document.getElementById("submitBtn");

let selectedImage = null;

fileInput.addEventListener("change", async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return clearImage();

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showStatus("Format gambar harus JPG, PNG, atau WEBP.", true);
    fileInput.value = "";
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showStatus("Ukuran file asli maksimal 5 MB.", true);
    fileInput.value = "";
    return;
  }

  try {
    selectedImage = await compressImage(file);
    if (selectedImage.dataUrl.length > 4 * 1024 * 1024) {
      selectedImage = null;
      fileInput.value = "";
      showStatus("Gambar masih terlalu besar setelah dikompres. Pilih gambar lain yang lebih kecil.", true);
      return;
    }
    imagePreview.src = selectedImage.dataUrl;
    fileName.textContent = `${file.name} • siap diunggah`;
    previewWrap.hidden = false;
    showStatus("");
  } catch (error) {
    showStatus("Gambar tidak dapat dibaca. Silakan pilih gambar lain.", true);
  }
});

document.getElementById("removeImage").addEventListener("click", clearImage);

function clearImage() {
  selectedImage = null;
  fileInput.value = "";
  imagePreview.removeAttribute("src");
  previewWrap.hidden = true;
}

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas tidak tersedia"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          dataUrl: canvas.toDataURL("image/jpeg", 0.78),
          mimeType: "image/jpeg",
          fileName: file.name.replace(/\.[^.]+$/, "") + ".jpg"
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function checkService() {
  try {
    const response = await fetch("/api/submit", { method: "GET" });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      showStatus(result.message || "Layanan database belum siap. Hubungi admin.", true);
    }
  } catch (_) {
    showStatus("Tidak dapat menghubungi layanan database. Periksa konfigurasi Cloudflare Pages.", true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showStatus("");

  const ownerName = document.getElementById("ownerName").value.trim();
  const businessName = document.getElementById("businessName").value.trim();

  if (!ownerName || !businessName || !selectedImage) {
    showStatus("Lengkapi Nama Owner, Nama Usaha, dan Gambar Usaha terlebih dahulu.", true);
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "MENGIRIM & MENYIMPAN DATA...";

  try {
    const response = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ownerName,
        businessName,
        imageData: selectedImage.dataUrl,
        imageMimeType: selectedImage.mimeType,
        imageFileName: selectedImage.fileName,
        source: "Landing Page Database Bisnis SMK PINTAR"
      })
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true) {
      throw new Error(result.message || `Server gagal menyimpan data (HTTP ${response.status}).`);
    }

    showStatus("BERHASIL! Data usaha dan gambar sudah tersimpan di database SMK PINTAR.");
    const message = [
      "Halo SMK PINTAR! Data usaha saya sudah berhasil dikirim ke Database Bisnis.",
      `Nama Owner: ${ownerName}`,
      `Nama Usaha: ${businessName}`,
      "Saya ingin mengajukan pembuatan landing page usaha. Mohon informasi langkah selanjutnya. Terima kasih!"
    ].join("\n");

    // Buka WA setelah respons sukses dari backend diterima.
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
    form.reset();
    clearImage();
  } catch (error) {
    showStatus(error.message || "Pengiriman gagal. Silakan coba kembali.", true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'KIRIM DATA USAHA <span>→</span>';
  }
});

checkService();
