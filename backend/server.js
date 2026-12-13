const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "mysqlşifrem",
  database: "ekampus_geri_donusum",
  waitForConnections: true,
  connectionLimit: 10
});

// Durum Kontrolü
app.get("/api/durum", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({
      mesaj: "E-Kampus Geri Donusum API ve MySQL baglantisi calisiyor!",
      tarih: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ hata: "Veri tabani baglanti hatasi", detay: err.message });
  }
});

// Toplama Noktaları Listeleme (GET)
app.get("/api/toplama-noktalari", async (req, res) => {
  try {
    const [satirlar] = await db.query(
      "SELECT id, ad, konum_aciklama FROM toplama_noktalari WHERE aktif = 1"
    );

    const sonuc = satirlar.map((satir) => ({
      id: satir.id,
      ad: satir.ad,
      konumAciklama: satir.konum_aciklama,
      atikTurleri: ["Kagit", "Plastik"]
    }));

    res.json(sonuc);
  } catch (err) {
    res.status(500).json({ hata: "Toplama noktalari alinamadi", detay: err.message });
  }
});

// Yeni Toplama Noktası Ekleme (POST)
app.post("/api/toplama-noktalari", async (req, res) => {
  try {
    const { ad, konumAciklama } = req.body;
    if (!ad || !ad.trim()) {
      return res.status(400).json({ hata: "Nokta adi zorunludur." });
    }

    const [sonuc] = await db.query(
      "INSERT INTO toplama_noktalari (ad, konum_aciklama) VALUES (?, ?)",
      [ad.trim(), (konumAciklama || "").trim()]
    );

    res.status(201).json({
      id: sonuc.insertId,
      ad: ad.trim(),
      konumAciklama: (konumAciklama || "").trim(),
      atikTurleri: ["Kagit", "Plastik"]
    });
  } catch (err) {
    res.status(500).json({ hata: "Yeni nokta eklenemedi", detay: err.message });
  }
});

// Toplama Noktası Silme (DELETE)
app.delete("/api/toplama-noktalari/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [sonuc] = await db.query(
      "DELETE FROM toplama_noktalari WHERE id = ?",
      [id]
    );

    if (sonuc.affectedRows === 0) {
      return res.status(404).json({ mesaj: "Toplama noktası bulunamadı." });
    }

    res.json({ mesaj: "Toplama noktası silindi." });
  } catch (hata) {
    console.error("Silme hatası:", hata);
    res.status(500).json({ mesaj: "Silme sırasında hata oluştu." });
  }
});

// Toplama Noktası Güncelleme (PUT)
app.put("/api/toplama-noktalari/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { ad, konumAciklama } = req.body;

    if (!ad || !ad.trim()) {
      return res.status(400).json({ mesaj: "Nokta adı zorunludur." });
    }

    const [sonuc] = await db.query(
      "UPDATE toplama_noktalari SET ad = ?, konum_aciklama = ? WHERE id = ?",
      [ad.trim(), (konumAciklama || "").trim(), id]
    );

    if (sonuc.affectedRows === 0) {
      return res.status(404).json({ mesaj: "Toplama noktası bulunamadı." });
    }

    res.json({
      id: Number(id),
      ad: ad.trim(),
      konumAciklama: (konumAciklama || "").trim(),
      atikTurleri: ["Kagit", "Plastik"]
    });
  } catch (hata) {
    console.error("Güncelleme hatası:", hata);
    res.status(500).json({ mesaj: "Güncelleme sırasında hata oluştu." });
  }
});

// --- PUAN, ROZET VE LİDERLİK SİSTEMİ ---
const puanTablosu = {
  Kagit: 10,
  Plastik: 15,
  Cam: 20,
  Metal: 25
};

let geriDonusumKayitlari = [];

function rozetHesapla(puan) {
  if (puan >= 100) return "Kampüs Çevre Elçisi";
  if (puan >= 50) return "Yeşil Kahraman";
  if (puan >= 20) return "Geri Dönüşüm Dostu";
  return "Yeni Başlayan";
}

app.get("/api/oduller", (req, res) => {
  const kullaniciPuanlari = {};

  for (const kayit of geriDonusumKayitlari) {
    kullaniciPuanlari[kayit.kullanici] =
      (kullaniciPuanlari[kayit.kullanici] || 0) + kayit.puan;
  }

  const liderlik = Object.entries(kullaniciPuanlari)
    .map(([kullanici, puan]) => ({
      kullanici,
      puan,
      rozet: rozetHesapla(puan)
    }))
    .sort((a, b) => b.puan - a.puan);

  const toplamPuan = liderlik.reduce((toplam, kisi) => toplam + kisi.puan, 0);

  res.json({
    toplamPuan,
    rozet: rozetHesapla(toplamPuan),
    liderlik
  });
});

app.post("/api/geri-donusum", (req, res) => {
  const { kullanici, atikTuru } = req.body;
  if (!kullanici || !kullanici.trim()) {
    return res.status(400).json({ mesaj: "Kullanıcı adı zorunludur." });
  }

  const tur = puanTablosu[atikTuru] ? atikTuru : "Kagit";
  const puan = puanTablosu[tur];

  const yeniKayit = {
    id: Date.now(),
    kullanici: kullanici.trim(),
    atikTuru: tur,
    puan
  };

  geriDonusumKayitlari.push(yeniKayit);
  res.status(201).json(yeniKayit);
});

app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde calisiyor`);
});
