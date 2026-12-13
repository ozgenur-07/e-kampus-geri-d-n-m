const express = require("express");
const cors = require("cors");
const path = require("path");
const mysql = require("mysql2/promise");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "kardelen.1",
  database: "ekampus_geri_donusum",
  waitForConnections: true,
  connectionLimit: 10
});

// Süresi dolan (7 günü geçen) ilanları temizleyen yardımcı fonksiyon
async function suresiGecenIlanlariTemizle() {
  await db.query("DELETE FROM ilanlar WHERE son_tarih <= NOW()");
}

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

// --- İKİNCİ EL EŞYA VE KİTAP (7 GÜNLÜK SÜRELİ İLANLAR) ---
app.get("/api/ilanlar", async (req, res) => {
  try {
    await suresiGecenIlanlariTemizle();

    const [satirlar] = await db.query(
      `SELECT id, baslik, tur, durum_notu, aciklama, paylasan, iletisim,
              olusturulma_tarihi, son_tarih,
              GREATEST(1, CEIL(TIMESTAMPDIFF(SECOND, NOW(), son_tarih) / 86400)) AS kalan_gun
       FROM ilanlar
       WHERE son_tarih > NOW()
       ORDER BY olusturulma_tarihi DESC`
    );

    res.json(satirlar);
  } catch (err) {
    res.status(500).json({ hata: "İlanlar alınamadı", detay: err.message });
  }
});

app.post("/api/ilanlar", async (req, res) => {
  try {
    await suresiGecenIlanlariTemizle();

    const { baslik, tur, durumNotu, aciklama, paylasan, iletisim } = req.body;
    if (!baslik || !baslik.trim() || !aciklama || !aciklama.trim() || !paylasan || !paylasan.trim()) {
      return res.status(400).json({ mesaj: "Başlık, açıklama ve paylaşan bilgisi zorunludur." });
    }

    const secilenTur = tur === "Esya" ? "Esya" : "Kitap";

    const [sonuc] = await db.query(
      `INSERT INTO ilanlar (baslik, tur, durum_notu, aciklama, paylasan, iletisim, son_tarih)
       VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))`,
      [
        baslik.trim(),
        secilenTur,
        (durumNotu || "").trim(),
        aciklama.trim(),
        paylasan.trim(),
        (iletisim || "").trim()
      ]
    );

    res.status(201).json({
      id: sonuc.insertId,
      mesaj: "İlan 7 gün süreyle yayına alındı."
    });
  } catch (err) {
    res.status(500).json({ hata: "İlan eklenemedi", detay: err.message });
  }
});

app.delete("/api/ilanlar/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [sonuc] = await db.query("DELETE FROM ilanlar WHERE id = ?", [id]);
    if (sonuc.affectedRows === 0) {
      return res.status(404).json({ mesaj: "İlan bulunamadı." });
    }
    res.json({ mesaj: "İlan silindi." });
  } catch (err) {
    res.status(500).json({ hata: "İlan silinemedi", detay: err.message });
  }
});

// --- SOSYALLEŞME VE MESAJLAŞMA ---
app.get("/api/mesajlar", async (req, res) => {
  try {
    const [satirlar] = await db.query(
      `SELECT id, gonderen, konu, icerik, olusturulma_tarihi
       FROM mesajlar
       ORDER BY olusturulma_tarihi DESC
       LIMIT 100`
    );
    res.json(satirlar);
  } catch (err) {
    res.status(500).json({ hata: "Mesajlar alınamadı", detay: err.message });
  }
});

app.post("/api/mesajlar", async (req, res) => {
  try {
    const { gonderen, konu, icerik } = req.body;
    if (!gonderen || !gonderen.trim() || !icerik || !icerik.trim()) {
      return res.status(400).json({ mesaj: "Gönderen adı ve mesaj içeriği zorunludur." });
    }

    const gecerliKonular = [
      "Genel Sohbet",
      "Ikinci El Sorusu",
      "Geri Donusum Ipucu",
      "Kampus Etkinligi"
    ];
    const secilenKonu = gecerliKonular.includes(konu) ? konu : "Genel Sohbet";

    const [sonuc] = await db.query(
      "INSERT INTO mesajlar (gonderen, konu, icerik) VALUES (?, ?, ?)",
      [gonderen.trim(), secilenKonu, icerik.trim()]
    );

    res.status(201).json({
      id: sonuc.insertId,
      gonderen: gonderen.trim(),
      konu: secilenKonu,
      icerik: icerik.trim()
    });
  } catch (err) {
    res.status(500).json({ hata: "Mesaj gönderilemedi", detay: err.message });
  }
});

// --- KULLANICI GİRİŞ / KAYIT (KULLANICI ADI + OKUL/KAMPÜS + BÖLÜM ZORUNLU) ---
app.post("/api/giris", async (req, res) => {
  const { kullaniciAdi, okulKampus, bolum } = req.body;

  if (!kullaniciAdi || !kullaniciAdi.trim() || !okulKampus || !okulKampus.trim() || !bolum || !bolum.trim()) {
    return res.status(400).json({ mesaj: "Kullanıcı adı, okul/kampüs ve bölüm alanları zorunludur." });
  }

  const temizAd = kullaniciAdi.trim();
  const temizKampus = okulKampus.trim();
  const temizBolum = bolum.trim();

  try {
    const [mevcut] = await db.query(
      "SELECT id, ad_soyad, eposta, rol, toplam_puan, rozet, okul_kampus, bolum FROM kullanicilar WHERE ad_soyad = ? LIMIT 1",
      [temizAd]
    );

    if (mevcut.length > 0) {
      await db.query(
        "UPDATE kullanicilar SET okul_kampus = ?, bolum = ? WHERE id = ?",
        [temizKampus, temizBolum, mevcut[0].id]
      );
      return res.json({
        kullanici: {
          ...mevcut[0],
          okul_kampus: temizKampus,
          bolum: temizBolum
        }
      });
    }

    // eposta sütunu NOT NULL UNIQUE olduğu için kullanıcı adından benzersiz bir dahili adres üretiyoruz
    const benzersizEposta = `${temizAd.toLowerCase().replace(/[^a-z0-9]/g, "")}_${Date.now()}@ekampus.local`;

    const [sonuc] = await db.query(
      "INSERT INTO kullanicilar (ad_soyad, eposta, rol, toplam_puan, rozet, okul_kampus, bolum) VALUES (?, ?, 'ogrenci', 0, 'Filiz', ?, ?)",
      [temizAd, benzersizEposta, temizKampus, temizBolum]
    );

    res.status(201).json({
      kullanici: {
        id: sonuc.insertId,
        ad_soyad: temizAd,
        eposta: benzersizEposta,
        rol: "ogrenci",
        toplam_puan: 0,
        rozet: "Filiz",
        okul_kampus: temizKampus,
        bolum: temizBolum
      }
    });
  } catch (hata) {
    console.error("Giriş hatası:", hata);
    res.status(500).json({ mesaj: "Kullanıcı girişi sırasında sunucu hatası oluştu." });
  }
});

// Sunucu çalışırken her saat başı süresi dolan ilanları temizle
setInterval(() => {
  suresiGecenIlanlariTemizle().catch((err) =>
    console.error("Süresi dolan ilan temizleme hatası:", err)
  );
}, 60 * 60 * 1000);

app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde calisiyor`);
});
