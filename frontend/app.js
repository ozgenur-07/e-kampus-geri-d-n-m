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

async function noktaSil(id) {
  try {
    const yanit = await fetch(`http://localhost:3000/api/toplama-noktalari/${id}`, {
      method: "DELETE"
    });

    if (!yanit.ok) {
      throw new Error("Kayıt silinemedi");
    }

    await noktalariGetir();
  } catch (hata) {
    if (durumMetni) {
      durumMetni.textContent = "Toplama noktası silinirken hata oluştu.";
    }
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
    const yanit = await fetch(`http://localhost:3000/api/toplama-noktalari/${nokta.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ad: yeniAd.trim(),
        konumAciklama: yeniKonum.trim()
      })
    });

    if (!yanit.ok) {
      throw new Error("Kayıt güncellenemedi");
    }

    await noktalariGetir();
  } catch (hata) {
    if (durumMetni) {
      durumMetni.textContent = "Toplama noktası güncellenirken hata oluştu.";
    }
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
  if (durumMetni) {
    durumMetni.textContent = "Veritabanından noktalar alınıyor...";
  }

  try {
    const yanit = await fetch("http://localhost:3000/api/toplama-noktalari");
    if (!yanit.ok) {
      throw new Error("Sunucu yanıtı alınamadı");
    }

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

async function odulleriGetir() {
  if (!liderlikListesi) return;

  try {
    const yanit = await fetch("http://localhost:3000/api/oduller");
    if (!yanit.ok) {
      throw new Error("Ödül verisi alınamadı");
    }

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
      const yanit = await fetch("http://localhost:3000/api/toplama-noktalari", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ad, konumAciklama })
      });

      if (!yanit.ok) {
        throw new Error("Kayıt eklenemedi");
      }

      if (noktaAdInput) noktaAdInput.value = "";
      if (noktaKonumInput) noktaKonumInput.value = "";
      await noktalariGetir();
    } catch (hata) {
      if (durumMetni) {
        durumMetni.textContent = "Yeni toplama noktası eklenirken hata oluştu.";
      }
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
      const yanit = await fetch("http://localhost:3000/api/geri-donusum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullanici, atikTuru })
      });

      if (!yanit.ok) {
        throw new Error("Geri dönüşüm kaydı eklenemedi");
      }

      if (ogrenciAdiInput) ogrenciAdiInput.value = "";
      await odulleriGetir();
    } catch (hata) {
      console.error(hata);
    }
  });
}

odulleriGetir();