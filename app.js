/*
  PENTING: Ganti APPS_SCRIPT_URL dengan URL Web App Google Apps Script
  setelah Code.gs dipasang dan di-deploy.
*/
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzRctUNokTLJ0e5Km2YXtO8B1Y42nrtTSssJlFYPzvSn72COWwbiHMDVSCJZAgKdvyj/exec";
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
    showStatus("Ukuran gambar maksimal 5 MB.", true);
    fileInput.value = "";
    return;
  }
  try {
    selectedImage = await compressImage(file);
    imagePreview.src = selectedImage.dataUrl;
    fileName.textContent = `${file.name} • siap diunggah`;
    previewWrap.hidden = false;
    showStatus("");
  } catch (err) {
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
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          dataUrl: canvas.toDataURL("image/jpeg", 0.82),
          mimeType: "image/jpeg",
          fileName: file.name.replace(/\.[^.]+$/, "") + ".jpg"
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showStatus("");
  const ownerName = document.getElementById("ownerName").value.trim();
  const businessName = document.getElementById("businessName").value.trim();

  if (!ownerName || !businessName || !selectedImage) {
    showStatus("Lengkapi nama owner, nama usaha, dan gambar usaha terlebih dahulu.", true);
    return;
  }
  if (!APPS_SCRIPT_URL.startsWith("https://script.google.com/")) {
    showStatus("Admin perlu memasang URL Google Apps Script pada file app.js terlebih dahulu.", true);
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = "MENGIRIM DATA...";

  const payload = {
    ownerName,
    businessName,
    imageData: selectedImage.dataUrl,
    imageMimeType: selectedImage.mimeType,
    imageFileName: selectedImage.fileName,
    source: "Landing Page Database Bisnis SMK PINTAR"
  };

  try {
    // text/plain + no-cors menghindari preflight CORS pada Google Apps Script.
    // Browser tidak dapat membaca balasan endpoint dalam mode no-cors.
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    showStatus("Permintaan pengiriman sudah diteruskan. WhatsApp akan terbuka untuk konfirmasi dan tindak lanjut.");
    const message = [
      "Halo SMK PINTAR! Saya sudah mengisi Database Bisnis.",
      `Nama Owner: ${ownerName}`,
      `Nama Usaha: ${businessName}`,
      "Saya ingin mengajukan pembuatan landing page usaha. Mohon informasi langkah selanjutnya. Terima kasih!"
    ].join("\n");
    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener");
    form.reset();
    clearImage();
  } catch (error) {
    showStatus("Pengiriman gagal karena koneksi. Periksa internet lalu coba kembali, atau hubungi WhatsApp kami.", true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'KIRIM DATA USAHA <span>→</span>';
  }
});
