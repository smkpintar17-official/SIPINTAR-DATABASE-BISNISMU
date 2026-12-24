/**
 * Cloudflare Pages Function: /api/submit
 * Environment variable wajib: APPS_SCRIPT_URL
 */
const corsHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}

async function callAppsScript(env, method, payload) {
  const endpoint = env.APPS_SCRIPT_URL;
  if (!endpoint || !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(endpoint)) {
    throw new Error("APPS_SCRIPT_URL belum diatur atau bukan URL Web App /exec yang benar.");
  }

  const options = {
    method,
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  };
  if (method === "POST") options.body = JSON.stringify(payload);

  const upstream = await fetch(endpoint, options);
  const text = await upstream.text();

  let result;
  try {
    result = JSON.parse(text);
  } catch (_) {
    throw new Error("Google Apps Script tidak mengembalikan JSON. Periksa deployment Web App, akses Anyone, dan URL /exec.");
  }

  if (!upstream.ok || result.ok !== true) {
    throw new Error(result.message || `Google Apps Script merespons HTTP ${upstream.status}.`);
  }
  return result;
}

export async function onRequestGet({ env }) {
  try {
    const result = await callAppsScript(env, "GET");
    return json({ ok: true, message: "Koneksi Google Apps Script aktif.", service: result.service || "Database Bisnis SMK PINTAR" });
  } catch (error) {
    return json({ ok: false, message: error.message || "Koneksi database gagal." }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json();
    const ownerName = String(data.ownerName || "").trim();
    const businessName = String(data.businessName || "").trim();
    const imageData = String(data.imageData || "");

    if (!ownerName || ownerName.length > 100) {
      return json({ ok: false, message: "Nama Owner wajib diisi (maksimal 100 karakter)." }, 400);
    }
    if (!businessName || businessName.length > 120) {
      return json({ ok: false, message: "Nama Usaha wajib diisi (maksimal 120 karakter)." }, 400);
    }
    if (!/^data:image\/jpeg;base64,/.test(imageData)) {
      return json({ ok: false, message: "Gambar tidak valid. Unggah ulang gambar JPG/PNG/WEBP." }, 400);
    }
    if (imageData.length > 4 * 1024 * 1024) {
      return json({ ok: false, message: "Ukuran gambar setelah kompresi terlalu besar (maksimal sekitar 3 MB)." }, 413);
    }

    const result = await callAppsScript(env, "POST", {
      ownerName,
      businessName,
      imageData,
      imageMimeType: "image/jpeg",
      imageFileName: String(data.imageFileName || "gambar-usaha.jpg").slice(0, 100),
      source: "Landing Page Database Bisnis SMK PINTAR"
    });

    return json({ ok: true, message: result.message || "Data berhasil disimpan." });
  } catch (error) {
    return json({ ok: false, message: error.message || "Terjadi kesalahan saat menyimpan data." }, 502);
  }
}
