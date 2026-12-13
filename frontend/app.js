const API_BASE = "http://localhost:3000/api";
const KULLANICI_DEPODU_ANAHTARI = "ekampus_aktif_kullanici";

const demoBtn = document.getElementById("demoBtn");
const durumMetni = document.getElementById("durumMetni");
const noktalarListesi = document.getElementById("noktalarListesi");
const noktaEkleForm = document.getElementById("noktaEkleForm");
const noktaAdInput = document.getElementById("noktaAdInput");
const noktaKonumInput = document.getElementById("noktaKonumInput");

const geriDonusumForm = document.getElementById("geriDonusumForm");
const ogrenciAdiInput = document.getElementById("ogrenciAdiInput");
const atikTuruSelect = document.getElementById("atikTuruSelect");
const toplamPuanMetni = document.getElementById("toplamPuanMetni");
const rozetMetni = document.getElementById("rozetMetni");
const liderlikListesi = document.getElementById("liderlikListesi");

const ilanEkleForm = document.getElementById("ilanEkleForm");
const ilanBaslikInput = document.getElementById("ilanBaslikInput");
const ilanTurSelect = document.getElementById("ilanTurSelect");
const ilanPaylasanInput = document.getElementById("ilanPaylasanInput");
const ilanDurumInput = document.getElementById("ilanDurumInput");
const ilanAciklamaInput = document.getElementById("ilanAciklamaInput");
const ilanIletisimInput = document.getElementById("ilanIletisimInput");
const ilanDurumMetni = document.getElementById("ilanDurumMetni");
const ilanlarListesi = document.getElementById("ilanlarListesi");

const mesajForm = document.getElementById("mesajForm");
const mesajGonderenInput = document.getElementById("mesajGonderenInput");
const mesajKonuSelect = document.getElementById("mesajKonuSelect");
const mesajIcerikInput = document.getElementById("mesajIcerikInput");
const mesajDurumMetni = document.getElementById("mesajDurumMetni");
const mesajlarListesi = document.getElementById("mesajlarListesi");

const girisForm = document.getElementById("girisForm");
const girisKullaniciAdi = document.getElementById("girisKullaniciAdi");
const girisOkulKampus = document.getElementById("girisOkulKampus");
const girisBolum = document.getElementById("girisBolum");
const girisDurumMetni = document.getElementById("girisDurumMetni");
const aktifKullaniciKutusu = document.getElementById("aktifKullaniciKutusu");
const aktifKullaniciAd = document.getElementById("aktifKullaniciAd");
const aktifKullaniciDetay = document.getElementById("aktifKullaniciDetay");
const cikisBtn = document.getElementById("cikisBtn");

// --- KULLANICI OTURUM YARDIMCILARI ---
function aktifKullaniciyiAl() {
  try {
    const ham = localStorage.getItem(KULLANICI_DEPODU_ANAHTARI);
    return ham ? JSON.parse(ham) : null;
  } catch (e) {
    return null;
  }
}

function aktifKullaniciyiKaydet(kullanici) {
  localStorage.setItem(KULLANICI_DEPODU_ANAHTARI, JSON.stringify(kullanici));
}

function aktifKullaniciyiTemizle() {
  localStorage.removeItem(KULLANICI_DEPODU_ANAHTARI);
}

function kullaniciArayuzunuGuncelle() {
  const kullanici = aktifKullaniciyiAl();

  if (kullanici) {
    if (ogrenciAdiInput && !ogrenciAdiInput.value) ogrenciAdiInput.value = kullanici.ad_soyad || "";
    if (ilanPaylasanInput && !ilanPaylasanInput.value) ilanPaylasanInput.value = kullanici.ad_soyad || "";
    if (mesajGonderenInput && !mesajGonderenInput.value) mesajGonderenInput.value = kullanici.ad_soyad || "";
  }

  if (aktifKullaniciKutusu && aktifKullaniciAd && aktifKullaniciDetay) {
    if (kullanici) {
      aktifKullaniciKutusu.classList.remove("d-none");
      aktifKullaniciAd.textContent = `Giriş yapıldı: ${kullanici.ad_soyad}`;
      aktifKullaniciDetay.textContent = `Okul / Kampüs: ${kullanici.okul_kampus} • Bölüm: ${kullanici.bolum}`;
      if (girisKullaniciAdi) girisKullaniciAdi.value = kullanici.ad_soyad || "";
      if (girisOkulKampus) girisOkulKampus.value = kullanici.okul_kampus || "";
      if (girisBolum) girisBolum.value = kullanici.bolum || "";
    } else {
      aktifKullaniciKutusu.classList.add("d-none");
    }
  }
}

// --- TOPLAMA NOKTALARI ---
async function noktaSil(id) {
  try {
    const yanit = await fetch(`${API_BASE}/toplama-noktalari/${id}`, {
      method: "DELETE"
    });
    if (!yanit.ok) throw new Error("Kayıt silinemedi");
    await noktalariGetir();
  } catch (hata) {
    if (durumMetni) durumMetni.textContent = "Toplama noktası silinirken hata oluştu.";
  }
}

async function noktaDuzenle(nokta) {
  const yeniAd = prompt("Yeni nokta adı:", nokta.ad);
  if (yeniAd === null) return;
  if (!yeniAd.trim()) {
    if (durumMetni) durumMetni.textContent = "Nokta adı boş olamaz.";
    return;
  }

  const yeniKonum = prompt("Yeni konum açıklaması:", nokta.konumAciklama || "");
  if (yeniKonum === null) return;

  try {
    const yanit = await fetch(`${API_BASE}/toplama-noktalari/${nokta.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ad: yeniAd.trim(),
        konumAciklama: yeniKonum.trim()
      })
    });
    if (!yanit.ok) throw new Error("Kayıt güncellenemedi");
    await noktalariGetir();
  } catch (hata) {
    if (durumMetni) durumMetni.textContent = "Toplama noktası güncellenirken hata oluştu.";
  }
}

function noktalariEkranaBas(noktalar) {
  if (!noktalarListesi) return;
  noktalarListesi.innerHTML = "";

  noktalar.forEach((nokta) => {
    const li = document.createElement("li");
    li.className = "list-group-item d-flex justify-content-between align-items-center";

    const konumEk = nokta.konumAciklama ? ` (${nokta.konumAciklama})` : "";
    const metinSpan = document.createElement("span");
    metinSpan.textContent = `${nokta.ad}${konumEk} — Atık Türleri: ${nokta.atikTurleri.join(", ")}`;

    const butonGrubu = document.createElement("div");
    butonGrubu.className = "d-flex gap-2";

    const duzenleButonu = document.createElement("button");
    duzenleButonu.type = "button";
    duzenleButonu.className = "btn btn-outline-primary btn-sm";
    duzenleButonu.textContent = "Düzenle";
    duzenleButonu.addEventListener("click", () => noktaDuzenle(nokta));

    const silButonu = document.createElement("button");
    silButonu.type = "button";
    silButonu.className = "btn btn-outline-danger btn-sm";
    silButonu.textContent = "Sil";
    silButonu.addEventListener("click", () => noktaSil(nokta.id));

    butonGrubu.appendChild(duzenleButonu);
    butonGrubu.appendChild(silButonu);

    li.appendChild(metinSpan);
    li.appendChild(butonGrubu);
    noktalarListesi.appendChild(li);
  });
}

async function noktalariGetir() {
  if (durumMetni) durumMetni.textContent = "Veritabanından noktalar alınıyor...";
  try {
    const yanit = await fetch(`${API_BASE}/toplama-noktalari`);
    if (!yanit.ok) throw new Error("Sunucu yanıtı alınamadı");

    const noktalar = await yanit.json();
    noktalariEkranaBas(noktalar);
    if (durumMetni) {
      durumMetni.textContent = `Bağlantı başarılı! ${noktalar.length} toplama noktası listelendi.`;
    }
  } catch (hata) {
    if (durumMetni) {
      durumMetni.textContent =
        "Sunucuya bağlanılamadı. 'node server.js' çalışıyor mu ve MySQL şifresi doğru mu kontrol edin.";
    }
  }
}

// --- PUAN VE ROZET ---
async function odulleriGetir() {
  if (!liderlikListesi) return;

  try {
    const yanit = await fetch(`${API_BASE}/oduller`);
    if (!yanit.ok) throw new Error("Ödül verisi alınamadı");

    const veri = await yanit.json();
    if (toplamPuanMetni) toplamPuanMetni.textContent = veri.toplamPuan;
    if (rozetMetni) rozetMetni.textContent = veri.rozet;

    liderlikListesi.innerHTML = "";
    veri.liderlik.forEach((kisi, sira) => {
      const li = document.createElement("li");
      li.className = "list-group-item d-flex justify-content-between align-items-center";
      li.textContent = `${sira + 1}. ${kisi.kullanici} — ${kisi.rozet}`;

      const rozetSpan = document.createElement("span");
      rozetSpan.className = "badge bg-success rounded-pill";
      rozetSpan.textContent = `${kisi.puan} puan`;

      li.appendChild(rozetSpan);
      liderlikListesi.appendChild(li);
    });
  } catch (hata) {
    console.error(hata);
  }
}

// --- İKİNCİ EL (7 GÜNLÜK SÜRELİ İLANLAR) ---
async function ilanSil(id) {
  try {
    const yanit = await fetch(`${API_BASE}/ilanlar/${id}`, { method: "DELETE" });
    if (!yanit.ok) throw new Error("İlan silinemedi");
    await ilanlariGetir();
  } catch (hata) {
    if (ilanDurumMetni) ilanDurumMetni.textContent = "İlan silinirken hata oluştu.";
  }
}

function ilanlariEkranaBas(ilanlar) {
  if (!ilanlarListesi) return;
  ilanlarListesi.innerHTML = "";

  if (!ilanlar.length) {
    ilanlarListesi.innerHTML =
      '<div class="col-12"><div class="alert alert-light border">Şu an yayında ilan bulunmuyor. Yeni bir ilan ekleyebilirsin.</div></div>';
    return;
  }

  ilanlar.forEach((ilan) => {
    const col = document.createElement("div");
    col.className = "col-md-6";

    const card = document.createElement("div");
    card.className = "card h-100 shadow-sm";

    const body = document.createElement("div");
    body.className = "card-body d-flex flex-column";

    const ustSatir = document.createElement("div");
    ustSatir.className = "d-flex justify-content-between align-items-start gap-2 mb-2";

    const baslikEl = document.createElement("h3");
    baslikEl.className = "h6 card-title mb-0";
    baslikEl.textContent = ilan.baslik;

    const rozetGrup = document.createElement("div");
    rozetGrup.className = "d-flex gap-1 flex-shrink-0";

    const turBadge = document.createElement("span");
    turBadge.className = `badge ${ilan.tur === "Kitap" ? "bg-primary" : "bg-info text-dark"}`;
    turBadge.textContent = ilan.tur === "Kitap" ? "Kitap" : "Eşya";

    const sureBadge = document.createElement("span");
    sureBadge.className = "badge bg-warning text-dark";
    sureBadge.textContent = `${ilan.kalan_gun} gün kaldı`;

    rozetGrup.appendChild(turBadge);
    rozetGrup.appendChild(sureBadge);

    ustSatir.appendChild(baslikEl);
    ustSatir.appendChild(rozetGrup);

    const aciklamaEl = document.createElement("p");
    aciklamaEl.className = "card-text small mb-2";
    aciklamaEl.textContent = ilan.aciklama;

    const metaEl = document.createElement("p");
    metaEl.className = "card-text small text-muted mb-3";
    const durumParca = ilan.durum_notu ? `Durum: ${ilan.durum_notu} • ` : "";
    const iletisimParca = ilan.iletisim ? ` • İletişim: ${ilan.iletisim}` : "";
    metaEl.textContent = `${durumParca}Paylaşan: ${ilan.paylasan}${iletisimParca}`;

    const silBtn = document.createElement("button");
    silBtn.type = "button";
    silBtn.className = "btn btn-outline-danger btn-sm align-self-start mt-auto";
    silBtn.textContent = "İlanı Kaldır";
    silBtn.addEventListener("click", () => ilanSil(ilan.id));

    body.appendChild(ustSatir);
    body.appendChild(aciklamaEl);
    body.appendChild(metaEl);
    body.appendChild(silBtn);
    card.appendChild(body);
    col.appendChild(card);
    ilanlarListesi.appendChild(col);
  });
}

async function ilanlariGetir() {
  if (!ilanlarListesi) return;
  try {
    const yanit = await fetch(`${API_BASE}/ilanlar`);
    if (!yanit.ok) throw new Error("İlanlar alınamadı");
    const ilanlar = await yanit.json();
    ilanlariEkranaBas(ilanlar);
  } catch (hata) {
    if (ilanDurumMetni) ilanDurumMetni.textContent = "İlanlar yüklenirken hata oluştu.";
  }
}

// --- SOSYALLEŞME VE MESAJLAŞMA ---
function mesajlariEkranaBas(mesajlar) {
  if (!mesajlarListesi) return;
  mesajlarListesi.innerHTML = "";

  if (!mesajlar.length) {
    mesajlarListesi.innerHTML =
      '<div class="alert alert-light border">Henüz mesaj yok. İlk paylaşımı sen yapabilirsin!</div>';
    return;
  }

  mesajlar.forEach((mesaj) => {
    const card = document.createElement("div");
    card.className = "card shadow-sm";

    const body = document.createElement("div");
    body.className = "card-body";

    const ust = document.createElement("div");
    ust.className = "d-flex justify-content-between align-items-center mb-2";

    const gonderenEl = document.createElement("strong");
    gonderenEl.textContent = mesaj.gonderen;

    const konuBadge = document.createElement("span");
    konuBadge.className = "badge bg-success";
    konuBadge.textContent = mesaj.konu;

    ust.appendChild(gonderenEl);
    ust.appendChild(konuBadge);

    const icerikEl = document.createElement("p");
    icerikEl.className = "mb-1";
    icerikEl.textContent = mesaj.icerik;

    const tarihEl = document.createElement("small");
    tarihEl.className = "text-muted";
    tarihEl.textContent = mesaj.olusturulma_tarihi
      ? new Date(mesaj.olusturulma_tarihi).toLocaleString("tr-TR")
      : "";

    body.appendChild(ust);
    body.appendChild(icerikEl);
    body.appendChild(tarihEl);
    card.appendChild(body);
    mesajlarListesi.appendChild(card);
  });
}

async function mesajlariGetir() {
  if (!mesajlarListesi) return;
  try {
    const yanit = await fetch(`${API_BASE}/mesajlar`);
    if (!yanit.ok) throw new Error("Mesajlar alınamadı");
    const mesajlar = await yanit.json();
    mesajlariEkranaBas(mesajlar);
  } catch (hata) {
    if (mesajDurumMetni) mesajDurumMetni.textContent = "Mesajlar yüklenirken hata oluştu.";
  }
}

// --- OLAY DİNLEYİCİLERİ ---
if (girisForm) {
  girisForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const kullaniciAdi = girisKullaniciAdi ? girisKullaniciAdi.value.trim() : "";
    const okulKampus = girisOkulKampus ? girisOkulKampus.value.trim() : "";
    const bolum = girisBolum ? girisBolum.value.trim() : "";

    if (!kullaniciAdi || !okulKampus || !bolum) {
      if (girisDurumMetni) {
        girisDurumMetni.textContent = "Lütfen kullanıcı adı, okul/kampüs ve bölüm alanlarını doldurun.";
      }
      return;
    }

    try {
      const yanit = await fetch(`${API_BASE}/giris`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullaniciAdi, okulKampus, bolum })
      });
      const veri = await yanit.json();
      if (!yanit.ok) throw new Error(veri.mesaj || "Giriş yapılamadı");

      aktifKullaniciyiKaydet(veri.kullanici);
      kullaniciArayuzunuGuncelle();
      if (girisDurumMetni) {
        girisDurumMetni.textContent = "Profiliniz kaydedildi ve giriş yapıldı.";
      }
    } catch (hata) {
      if (girisDurumMetni) {
        girisDurumMetni.textContent = hata.message || "Giriş sırasında hata oluştu.";
      }
    }
  });
}

if (cikisBtn) {
  cikisBtn.addEventListener("click", () => {
    aktifKullaniciyiTemizle();
    if (girisForm) girisForm.reset();
    if (aktifKullaniciKutusu) aktifKullaniciKutusu.classList.add("d-none");
    if (girisDurumMetni) girisDurumMetni.textContent = "Çıkış yapıldı.";
  });
}

if (demoBtn) {
  demoBtn.addEventListener("click", noktalariGetir);
}

if (noktaEkleForm) {
  noktaEkleForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ad = noktaAdInput ? noktaAdInput.value.trim() : "";
    const konumAciklama = noktaKonumInput ? noktaKonumInput.value.trim() : "";
    if (!ad) return;

    try {
      const yanit = await fetch(`${API_BASE}/toplama-noktalari`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ad, konumAciklama })
      });
      if (!yanit.ok) throw new Error("Kayıt eklenemedi");

      if (noktaAdInput) noktaAdInput.value = "";
      if (noktaKonumInput) noktaKonumInput.value = "";
      await noktalariGetir();
    } catch (hata) {
      if (durumMetni) durumMetni.textContent = "Yeni toplama noktası eklenirken hata oluştu.";
    }
  });
}

if (geriDonusumForm) {
  geriDonusumForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const kullanici = ogrenciAdiInput ? ogrenciAdiInput.value.trim() : "";
    const atikTuru = atikTuruSelect ? atikTuruSelect.value : "Kagit";
    if (!kullanici) return;

    try {
      const yanit = await fetch(`${API_BASE}/geri-donusum`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullanici, atikTuru })
      });
      if (!yanit.ok) throw new Error("Geri dönüşüm kaydı eklenemedi");

      if (ogrenciAdiInput) ogrenciAdiInput.value = "";
      await odulleriGetir();
    } catch (hata) {
      console.error(hata);
    }
  });
}

if (ilanEkleForm) {
  ilanEkleForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const baslik = ilanBaslikInput ? ilanBaslikInput.value.trim() : "";
    const tur = ilanTurSelect ? ilanTurSelect.value : "Kitap";
    const paylasan = ilanPaylasanInput ? ilanPaylasanInput.value.trim() : "";
    const durumNotu = ilanDurumInput ? ilanDurumInput.value.trim() : "";
    const aciklama = ilanAciklamaInput ? ilanAciklamaInput.value.trim() : "";
    const iletisim = ilanIletisimInput ? ilanIletisimInput.value.trim() : "";

    if (!baslik || !paylasan || !aciklama) return;

    try {
      const yanit = await fetch(`${API_BASE}/ilanlar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baslik, tur, durumNotu, aciklama, paylasan, iletisim })
      });
      if (!yanit.ok) throw new Error("İlan eklenemedi");

      if (ilanBaslikInput) ilanBaslikInput.value = "";
      if (ilanPaylasanInput) ilanPaylasanInput.value = "";
      if (ilanDurumInput) ilanDurumInput.value = "";
      if (ilanAciklamaInput) ilanAciklamaInput.value = "";
      if (ilanIletisimInput) ilanIletisimInput.value = "";
      if (ilanDurumMetni) ilanDurumMetni.textContent = "İlan eklendi ve 7 gün süreyle yayına alındı.";

      await ilanlariGetir();
    } catch (hata) {
      if (ilanDurumMetni) ilanDurumMetni.textContent = "İlan eklenirken hata oluştu.";
    }
  });
}

if (mesajForm) {
  mesajForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const gonderen = mesajGonderenInput ? mesajGonderenInput.value.trim() : "";
    const konu = mesajKonuSelect ? mesajKonuSelect.value : "Genel Sohbet";
    const icerik = mesajIcerikInput ? mesajIcerikInput.value.trim() : "";
    if (!gonderen || !icerik) return;

    try {
      const yanit = await fetch(`${API_BASE}/mesajlar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gonderen, konu, icerik })
      });
      if (!yanit.ok) throw new Error("Mesaj gönderilemedi");

      if (mesajIcerikInput) mesajIcerikInput.value = "";
      if (mesajDurumMetni) mesajDurumMetni.textContent = "Mesajınız paylaşıldı.";
      await mesajlariGetir();
    } catch (hata) {
      if (mesajDurumMetni) mesajDurumMetni.textContent = "Mesaj gönderilirken hata oluştu.";
    }
  });
}

// --- SAYFA AÇILDIĞINDA İLGİLİ VERİLERİ YÜKLE ---
kullaniciArayuzunuGuncelle();
if (noktalarListesi) {
  noktalariGetir();
}
if (liderlikListesi) {
  odulleriGetir();
}
if (ilanlarListesi) {
  ilanlariGetir();
}
if (mesajlarListesi) {
  mesajlariGetir();
}
