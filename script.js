
(() => {
"use strict";

const $ = selector => document.querySelector(selector);

const store = {
  get(key, fallback = []) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }
};

const tools = [
  {id:"word",name:"Kelime Sayacı",desc:"Kelime, karakter ve cümle sayısını hesapla.",icon:"📝",cat:"text"},
  {id:"case",name:"Büyük / Küçük Harf",desc:"Metninin harf biçimini değiştir.",icon:"🔠",cat:"text"},
  {id:"clean",name:"Metin Temizleyici",desc:"Fazla boşlukları temizle.",icon:"🧹",cat:"text"},
  {id:"reverse",name:"Ters Metin",desc:"Metnini tersten yazdır.",icon:"↩️",cat:"text"},
  {id:"empty",name:"Boş Satır Silici",desc:"Boş satırları kaldır.",icon:"📄",cat:"text"},
  {id:"dedupe",name:"Tekrarlı Satırları Sil",desc:"Tekrarlanan satırları ayıkla.",icon:"♻️",cat:"text"},
  {id:"slug",name:"URL Slug Oluşturucu",desc:"Başlıklardan bağlantı metni üret.",icon:"🔗",cat:"developer"},
  {id:"html",name:"HTML Karakter Dönüştürücü",desc:"Özel karakterleri HTML biçimine dönüştür.",icon:"＜＞",cat:"developer"},
  {id:"percent",name:"Yüzde Hesaplama",desc:"Bir sayının yüzdesini bul.",icon:"％",cat:"math"},
  {id:"discount",name:"İndirim Hesaplama",desc:"İndirimli fiyatı hesapla.",icon:"🏷️",cat:"math"},
  {id:"split",name:"Hesap Paylaştırıcı",desc:"Toplam tutarı kişi sayısına böl.",icon:"🧾",cat:"math"},
  {id:"unit",name:"Birim Dönüştürücü",desc:"Uzunluk ve ağırlık birimlerini dönüştür.",icon:"📏",cat:"utility"},
  {id:"age",name:"Yaş Hesaplayıcı",desc:"Doğum tarihine göre yaşını hesapla.",icon:"🎂",cat:"date"},
  {id:"datediff",name:"İki Tarih Arası",desc:"İki tarih arasındaki gün farkını bul.",icon:"📅",cat:"date"},
  {id:"countdown",name:"Geri Sayım",desc:"Hedef tarihe kalan süreyi gör.",icon:"⏳",cat:"date"},
  {id:"json",name:"JSON Biçimlendirici",desc:"JSON verisini düzenle ve doğrula.",icon:"{ }",cat:"developer"},
  {id:"base64",name:"Base64 Dönüştürücü",desc:"Metni Base64 biçimine dönüştür.",icon:"🔐",cat:"developer"},
  {id:"url",name:"URL Kodlayıcı / Çözücü",desc:"URL metnini kodla veya çöz.",icon:"🌐",cat:"developer"},
  {id:"uuid",name:"UUID Oluşturucu",desc:"Benzersiz UUID kodları üret.",icon:"🆔",cat:"developer"},
  {id:"password",name:"Şifre Oluşturucu",desc:"Rastgele şifre oluştur.",icon:"🔑",cat:"utility"},
  {id:"random",name:"Rastgele Sayı",desc:"Belirlediğin aralıkta sayı üret.",icon:"🎲",cat:"math"},
  {id:"lorem",name:"Örnek Metin",desc:"Örnek metin üret.",icon:"📃",cat:"text"},
  {id:"color",name:"Renk Dönüştürücü",desc:"HEX ve RGB renk değerlerini gör.",icon:"🎨",cat:"utility"},
  {id:"timestamp",name:"Unix Zamanı",desc:"Tarih ile Unix zamanını dönüştür.",icon:"⌚",cat:"developer"}
];

const categoryLabels = {
  text:"Metin",
  math:"Hesaplama",
  date:"Tarih",
  developer:"Geliştirici",
  utility:"Diğer"
};

let activeCategory = "all";
let activeTool = null;
let toastTimer;

let favorites = store.get("toolify_favorites", []);
let recent = store.get("toolify_recent", []);

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 2300);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  })[char]);
}

function updateFavoriteCount() {
  $("#favoriteCount").textContent = favorites.length;
}

function renderTools() {
  let list = tools.filter(tool => {
    const categoryMatch =
      activeCategory === "all" ||
      (activeCategory === "favorites"
        ? favorites.includes(tool.id)
        : tool.cat === activeCategory);

    const query = $("#searchInput").value.trim().toLocaleLowerCase("tr");
    const searchMatch =
      (tool.name + " " + tool.desc).toLocaleLowerCase("tr").includes(query);

    return categoryMatch && searchMatch;
  });

  const sort = $("#sortSelect").value;

  if (sort === "az") {
    list.sort((a,b) => a.name.localeCompare(b.name,"tr"));
  }

  if (sort === "recent") {
    list.sort((a,b) => {
      const ai = recent.indexOf(a.id);
      const bi = recent.indexOf(b.id);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  }

  $("#toolsGrid").innerHTML = list.map(tool => `
    <article class="tool-card" role="button" tabindex="0" data-open="${tool.id}">
      <div class="tool-card-top">
        <div class="tool-icon">${tool.icon}</div>
        <span class="tool-category">${categoryLabels[tool.cat]}</span>
      </div>
      <h3>${tool.name}</h3>
      <p>${tool.desc}</p>
      <div class="tool-card-bottom">
        <span class="tool-open">Aracı aç →</span>
        <button class="favorite-btn ${favorites.includes(tool.id) ? "active" : ""}"
          data-fav="${tool.id}" aria-label="Favorilere ekle">
          ${favorites.includes(tool.id) ? "★" : "☆"}
        </button>
      </div>
    </article>
  `).join("");

  $("#emptyState").hidden = list.length > 0;
  $("#toolCount").textContent = `${list.length} araç`;
  $("#toolStat").textContent = `${tools.length}+`;
}

function renderRecent() {
  const ids = [...new Set(recent.slice(0,4))];

  if (!ids.length) {
    ids.push("word","json","percent","password");
  }

  $("#recentGrid").innerHTML = ids.map(id => {
    const tool = tools.find(item => item.id === id);
    if (!tool) return "";

    return `
      <button class="quick-card" data-open="${tool.id}">
        <b>${tool.icon} ${tool.name}</b>
        <span>${recent.includes(id) ? "Son kullandığın araç" : "Hızlı başlangıç"}</span>
      </button>
    `;
  }).join("");
}

function field(label,id,placeholder="",type="text") {
  return `
    <div class="field">
      <label for="${id}">${label}</label>
      <input id="${id}" type="${type}" placeholder="${placeholder}">
    </div>
  `;
}

function area(label,id,placeholder="Metnini buraya yaz...") {
  return `
    <div class="field">
      <label for="${id}">${label}</label>
      <textarea id="${id}" placeholder="${placeholder}"></textarea>
    </div>
  `;
}

function buttons(items) {
  return `
    <div class="button-row">
      ${items.map(item => `
        <button class="action-btn" data-action="${item[0]}">${item[1]}</button>
      `).join("")}
    </div>
  `;
}

function result(value) {
  return `
    <div class="result-box">
      <div class="result-label">Sonuç</div>
      <div class="result-value" id="resultValue">${escapeHTML(value)}</div>
      <div class="button-row">
        <button class="secondary-btn" id="copyResult">Sonucu kopyala</button>
        <button class="secondary-btn" id="downloadResult">TXT indir</button>
      </div>
    </div>
  `;
}

function toolForm(tool) {
  switch(tool.id) {
    case "word":
      return area("Metin","textInput") + `
        <div class="live-stats" id="wordStats">
          <div class="live-stat"><strong>0</strong><span>Kelime</span></div>
          <div class="live-stat"><strong>0</strong><span>Karakter</span></div>
          <div class="live-stat"><strong>0</strong><span>Cümle</span></div>
        </div>
      `;

    case "case":
      return area("Dönüştürülecek metin","textInput") +
        buttons([["upper","BÜYÜK HARF"],["lower","küçük harf"],["title","Baş Harfleri Büyüt"]]);

    case "clean":
    case "reverse":
    case "empty":
    case "dedupe":
      return area("Metin","textInput") + buttons([["run","Dönüştür"]]);

    case "slug":
      return field("Başlık","textInput","Örnek başlık yaz") +
        buttons([["run","Slug oluştur"]]);

    case "html":
      return area("Metin","textInput") +
        buttons([["encode","HTML kodla"],["decode","HTML çöz"]]);

    case "percent":
    case "discount":
    case "split":
      return `
        <div class="field-row">
          ${field("Birinci değer","numA","100","number")}
          ${field("İkinci değer","numB",tool.id === "split" ? "4" : "20","number")}
        </div>
      ` + buttons([["run","Hesapla"]]);

    case "unit":
      return `
        <div class="field-row">
          ${field("Değer","numA","1","number")}
          <div class="field">
            <label for="unitType">Dönüşüm</label>
            <select id="unitType">
              <option value="km-mi">Kilometre → Mil</option>
              <option value="mi-km">Mil → Kilometre</option>
              <option value="m-ft">Metre → Feet</option>
              <option value="kg-lb">Kilogram → Pound</option>
              <option value="lb-kg">Pound → Kilogram</option>
              <option value="cm-in">Santimetre → İnç</option>
            </select>
          </div>
        </div>
      ` + buttons([["run","Dönüştür"]]);

    case "age":
      return field("Doğum tarihi","dateA","","date") +
        buttons([["run","Yaşı hesapla"]]);

    case "datediff":
      return `<div class="field-row">
        ${field("Başlangıç tarihi","dateA","","date")}
        ${field("Bitiş tarihi","dateB","","date")}
      </div>` + buttons([["run","Gün farkını bul"]]);

    case "countdown":
      return field("Hedef tarih ve saat","dateTime","","datetime-local") +
        buttons([["run","Kalan süreyi hesapla"]]);

    case "json":
      return area("JSON verisi","textInput") +
        buttons([["format","Biçimlendir"],["minify","Küçült"],["validate","Doğrula"]]);

    case "base64":
      return area("Metin","textInput") +
        buttons([["encode","Base64 kodla"],["decode","Base64 çöz"]]);

    case "url":
      return area("Metin veya URL","textInput") +
        buttons([["encode","URL kodla"],["decode","URL çöz"]]);

    case "uuid":
      return field("Kaç adet üretilecek?","numA","5","number") +
        buttons([["run","UUID üret"]]);

    case "password":
      return field("Şifre uzunluğu","numA","16","number") + `
        <div class="check-grid">
          <label><input type="checkbox" id="pwUpper" checked> Büyük harf</label>
          <label><input type="checkbox" id="pwLower" checked> Küçük harf</label>
          <label><input type="checkbox" id="pwNumbers" checked> Sayılar</label>
          <label><input type="checkbox" id="pwSymbols"> Semboller</label>
        </div>
      ` + buttons([["run","Şifre oluştur"]]);

    case "random":
      return `<div class="field-row">
        ${field("Minimum","numA","1","number")}
        ${field("Maksimum","numB","100","number")}
      </div>` + buttons([["run","Sayı üret"]]);

    case "lorem":
      return field("Paragraf sayısı","numA","2","number") +
        buttons([["run","Metin oluştur"]]);

    case "color":
      return `<div class="field">
        <label for="colorInput">Renk seç</label>
        <input id="colorInput" type="color" value="#168653">
      </div>` + buttons([["run","Renk kodunu göster"]]);

    case "timestamp":
      return field("Tarih (boş bırakırsan şu an)","dateTime","","datetime-local") +
        buttons([["run","Unix zamanını bul"]]);

    default:
      return "<p>Bu araç bulunamadı.</p>";
  }
}

function openTool(id) {
  const tool = tools.find(item => item.id === id);
  if (!tool) return;

  activeTool = tool;
  recent = [id, ...recent.filter(item => item !== id)].slice(0,12);
  store.set("toolify_recent",recent);
  renderRecent();

  $("#modalIcon").textContent = tool.icon;
  $("#modalTitle").textContent = tool.name;
  $("#modalDescription").textContent = tool.desc;
  $("#modalBody").innerHTML = toolForm(tool);

  $("#modalBackdrop").hidden = false;
  document.body.style.overflow = "hidden";

  if (id === "word") {
    $("#textInput").addEventListener("input",updateWordStats);
  }
}

function closeModal() {
  $("#modalBackdrop").hidden = true;
  document.body.style.overflow = "";
  activeTool = null;
}

function updateWordStats() {
  const text = $("#textInput").value;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = text.length;
  const sentences = (trimmed.match(/[.!?]+/g) || []).length;

  $("#wordStats").innerHTML = [words,chars,sentences].map((value,index) => `
    <div class="live-stat">
      <strong>${value}</strong>
      <span>${["Kelime","Karakter","Cümle"][index]}</span>
    </div>
  `).join("");
}

function showResult(value) {
  const old = $("#resultBox");
  if (old) old.remove();
  $("#modalBody").insertAdjacentHTML("beforeend",result(String(value)));
}

function secureRandomInt(min,max) {
  const range = max - min + 1;
  if (range <= 0 || range > 4294967295) {
    throw new Error("Sayı aralığı çok büyük.");
  }

  const limit = Math.floor(4294967296 / range) * range;
  const values = new Uint32Array(1);

  do {
    crypto.getRandomValues(values);
  } while (values[0] >= limit);

  return min + (values[0] % range);
}

function runAction(action) {
  if (!activeTool) return;

  const id = activeTool.id;
  const a = $("#numA")?.value;
  const b = $("#numB")?.value;
  const text = $("#textInput")?.value ?? "";
  let output = "";

  try {
    switch(id) {
      case "case":
        if (action === "upper") output = text.toLocaleUpperCase("tr");
        if (action === "lower") output = text.toLocaleLowerCase("tr");
        if (action === "title") {
          output = text.toLocaleLowerCase("tr").replace(/(^|[\s-])(\p{L})/gu,
            (_,space,char) => space + char.toLocaleUpperCase("tr"));
        }
        break;

      case "clean":
        output = text.replace(/[ \t]+/g," ").split("\n")
          .map(line => line.trim()).join("\n").trim();
        break;

      case "reverse":
        output = Array.from(text).reverse().join("");
        break;

      case "empty":
        output = text.split(/\r?\n/).filter(line => line.trim()).join("\n");
        break;

      case "dedupe":
        output = [...new Set(text.split(/\r?\n/)
          .map(line => line.trim()).filter(Boolean))].join("\n");
        break;

      case "slug":
        output = text.toLocaleLowerCase("tr")
          .replace(/ı/g,"i").replace(/ğ/g,"g").replace(/ü/g,"u")
          .replace(/ş/g,"s").replace(/ö/g,"o").replace(/ç/g,"c")
          .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
          .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
        break;

      case "html":
        if (action === "encode") {
          output = text.replace(/&/g,"&amp;").replace(/</g,"&lt;")
            .replace(/>/g,"&gt;").replace(/"/g,"&quot;")
            .replace(/'/g,"&#39;");
        } else {
          const doc = new DOMParser().parseFromString(text,"text/html");
          output = doc.documentElement.textContent;
        }
        break;

      case "percent": {
        const n = Number(a), p = Number(b);
        if (!Number.isFinite(n) || !Number.isFinite(p)) throw Error("Geçerli sayılar gir.");
        output = `${n} sayısının %${p} değeri: ${n*p/100}`;
        break;
      }

      case "discount": {
        const price = Number(a), discount = Number(b);
        if (!Number.isFinite(price) || !Number.isFinite(discount) || price < 0 || discount < 0 || discount > 100) {
          throw Error("Fiyat ve indirim oranını kontrol et.");
        }
        output = `İndirimli fiyat: ${(price*(1-discount/100)).toFixed(2)}\nTasarruf: ${(price*discount/100).toFixed(2)}`;
        break;
      }

      case "split": {
        const total = Number(a), people = Number(b);
        if (!Number.isFinite(total) || !Number.isFinite(people) || total < 0 || people <= 0) {
          throw Error("Tutar ve kişi sayısını kontrol et.");
        }
        output = `Kişi başı: ${(total/people).toFixed(2)}`;
        break;
      }

      case "unit": {
        const value = Number(a);
        const conversions = {
          "km-mi":[0.621371,"mil"],
          "mi-km":[1.60934,"km"],
          "m-ft":[3.28084,"feet"],
          "kg-lb":[2.20462,"lb"],
          "lb-kg":[0.453592,"kg"],
          "cm-in":[0.393701,"inç"]
        };
        if (!Number.isFinite(value)) throw Error("Geçerli bir değer gir.");
        const conversion = conversions[$("#unitType").value];
        output = `${(value*conversion[0]).toFixed(4)} ${conversion[1]}`;
        break;
      }

      case "age": {
        const date = new Date($("#dateA").value + "T00:00:00");
        if (isNaN(date)) throw Error("Doğum tarihini seç.");
        const now = new Date();
        let age = now.getFullYear() - date.getFullYear();
        const month = now.getMonth() - date.getMonth();
        if (month < 0 || (month === 0 && now.getDate() < date.getDate())) age--;
        if (age < 0) throw Error("Doğum tarihi gelecekte olamaz.");
        output = `Yaşın: ${age}`;
        break;
      }

      case "datediff": {
        const first = new Date($("#dateA").value);
        const second = new Date($("#dateB").value);
        if (isNaN(first) || isNaN(second)) throw Error("İki tarihi de seç.");
        output = `İki tarih arasında ${Math.abs(Math.round((second-first)/86400000))} gün var.`;
        break;
      }

      case "countdown": {
        const date = new Date($("#dateTime").value);
        if (isNaN(date)) throw Error("Hedef tarih ve saati seç.");
        let ms = date - Date.now();
        if (ms < 0) throw Error("Seçtiğin tarih geçmişte.");
        const days = Math.floor(ms/86400000);
        ms %= 86400000;
        const hours = Math.floor(ms/3600000);
        ms %= 3600000;
        const minutes = Math.floor(ms/60000);
        output = `${days} gün, ${hours} saat, ${minutes} dakika kaldı.`;
        break;
      }

      case "json": {
        const parsed = JSON.parse(text);
        output = action === "minify" ? JSON.stringify(parsed) :
          action === "validate" ? "JSON geçerli." : JSON.stringify(parsed,null,2);
        break;
      }

      case "base64":
        output = action === "encode"
          ? btoa(unescape(encodeURIComponent(text)))
          : decodeURIComponent(escape(atob(text.trim())));
        break;

      case "url":
        output = action === "encode" ? encodeURIComponent(text) : decodeURIComponent(text);
        break;

      case "uuid": {
        const count = Math.max(1,Math.min(50,Number(a)||1));
        output = Array.from({length:count},() => crypto.randomUUID()).join("\n");
        break;
      }

      case "password": {
        const length = Math.max(6,Math.min(128,Number(a)||16));
        let chars = "";
        if ($("#pwUpper").checked) chars += "ABCDEFGHJKLMNPQRSTUVWXYZ";
        if ($("#pwLower").checked) chars += "abcdefghijkmnopqrstuvwxyz";
        if ($("#pwNumbers").checked) chars += "23456789";
        if ($("#pwSymbols").checked) chars += "!@#$%^&*()-_=+[]{}";
        if (!chars) throw Error("En az bir karakter türü seç.");

        const bytes = new Uint32Array(length);
        crypto.getRandomValues(bytes);
        output = Array.from(bytes,value => chars[value % chars.length]).join("");
        break;
      }

      case "random": {
        const min = Math.ceil(Number(a));
        const max = Math.floor(Number(b));
        if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) {
          throw Error("Minimum ve maksimum değerleri kontrol et.");
        }
        output = String(secureRandomInt(min,max));
        break;
      }

      case "lorem": {
        const count = Math.max(1,Math.min(10,Number(a)||1));
        const sample = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae justo sed neque posuere facilisis. Donec euismod, sapien at consequat feugiat, erat lorem tincidunt nisi, vel luctus sem neque sed arcu.";
        output = Array.from({length:count},() => sample).join("\n\n");
        break;
      }

      case "color": {
        const hex = $("#colorInput").value;
        const red = parseInt(hex.slice(1,3),16);
        const green = parseInt(hex.slice(3,5),16);
        const blue = parseInt(hex.slice(5,7),16);
        output = `HEX: ${hex.toUpperCase()}\nRGB: rgb(${red}, ${green}, ${blue})`;
        break;
      }

      case "timestamp": {
        const value = $("#dateTime").value;
        const date = value ? new Date(value) : new Date();
        if (isNaN(date)) throw Error("Geçerli tarih seç.");
        output = `Unix saniye: ${Math.floor(date.getTime()/1000)}\nUnix milisaniye: ${date.getTime()}`;
        break;
      }
    }

    showResult(output);

  } catch(error) {
    toast(error.message || "İşlem sırasında hata oluştu.");
  }
}

$("#toolsGrid").addEventListener("click",event => {
  const favoriteButton = event.target.closest("[data-fav]");

  if (favoriteButton) {
    event.stopPropagation();
    const id = favoriteButton.dataset.fav;
    favorites = favorites.includes(id)
      ? favorites.filter(item => item !== id)
      : [...favorites,id];

    store.set("toolify_favorites",favorites);
    updateFavoriteCount();
    renderTools();
    return;
  }

  const card = event.target.closest("[data-open]");
  if (card) openTool(card.dataset.open);
});

$("#toolsGrid").addEventListener("keydown",event => {
  if ((event.key === "Enter" || event.key === " ") &&
      event.target.matches(".tool-card")) {
    event.preventDefault();
    openTool(event.target.dataset.open);
  }
});

$("#recentGrid").addEventListener("click",event => {
  const button = event.target.closest("[data-open]");
  if (button) openTool(button.dataset.open);
});

$("#categoryBar").addEventListener("click",event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  activeCategory = button.dataset.category;

  document.querySelectorAll(".category-btn").forEach(item => {
    item.classList.toggle("active",item === button);
  });

  renderTools();
});

$("#searchInput").addEventListener("input",renderTools);

$("#searchForm").addEventListener("submit",event => {
  event.preventDefault();
  $("#tools").scrollIntoView({behavior:"smooth"});
});

$("#sortSelect").addEventListener("change",renderTools);

$("#clearSearch").addEventListener("click",() => {
  $("#searchInput").value = "";
  activeCategory = "all";

  $("#categoryBar").querySelectorAll("button").forEach(button => {
    button.classList.toggle("active",button.dataset.category === "all");
  });

  renderTools();
});

$("#favoritesNav").addEventListener("click",() => {
  activeCategory = "favorites";

  $("#categoryBar").querySelectorAll("button").forEach(button => {
    button.classList.toggle("active",button.dataset.category === "favorites");
  });

  renderTools();
  $("#tools").scrollIntoView({behavior:"smooth"});
});

$("#themeToggle").addEventListener("click",() => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  store.set("toolify_theme",dark ? "dark" : "light");
  $("#themeToggle").textContent = dark ? "☀" : "☾";
});

$("#menuToggle").addEventListener("click",() => {
  $("#mobileNav").hidden = !$("#mobileNav").hidden;
});

$("#closeModal").addEventListener("click",closeModal);

$("#modalBackdrop").addEventListener("click",event => {
  if (event.target === $("#modalBackdrop")) closeModal();
});

$("#modalBody").addEventListener("click",event => {
  const action = event.target.dataset.action;

  if (action) {
    runAction(action);
    return;
  }

  if (event.target.id === "copyResult") {
    const text = $("#resultValue")?.textContent || "";
    navigator.clipboard.writeText(text)
      .then(() => toast("Sonuç kopyalandı."))
      .catch(() => toast("Kopyalama desteklenmiyor."));
  }

  if (event.target.id === "downloadResult") {
    const text = $("#resultValue")?.textContent || "";
    const url = URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "toolify-sonuc.txt";
    link.click();
    URL.revokeObjectURL(url);
  }
});

document.addEventListener("keydown",event => {
  if (event.key === "Escape") closeModal();

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#searchInput").focus();
    $("#searchInput").select();
  }
});

const savedTheme = store.get("toolify_theme","light");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
  $("#themeToggle").textContent = "☀";
}

$("#year").textContent = new Date().getFullYear();

updateFavoriteCount();
renderTools();
renderRecent();

})();
/* ==========================================
   TOOLIFY 2.0 — EXTRA FEATURES
   ========================================== */

(() => {
    "use strict";

    const $ = (selector, parent = document) =>
        parent.querySelector(selector);

    const $$ = (selector, parent = document) =>
        [...parent.querySelectorAll(selector)];

    const storage = {
        get(key, fallback = []) {
            try {
                return JSON.parse(localStorage.getItem(key)) ?? fallback;
            } catch {
                return fallback;
            }
        },
        set(key, value) {
            localStorage.setItem(key, JSON.stringify(value));
        }
    };

    const grid = $("#toolsGrid");
    if (!grid) return;

    /* ---------- EXTRA SECTIONS ---------- */

    const extraSections = document.createElement("div");
    extraSections.id = "toolifyExtraSections";

    extraSections.innerHTML = `
        <section class="extra-section" id="popularToolsSection">
            <div class="extra-heading">
                <div>
                    <span class="extra-eyebrow">TOOLIFY ÖNERİYOR</span>
                    <h2>Popüler Araçlar</h2>
                    <p>Hemen kullanabileceğin öne çıkan araçlar.</p>
                </div>
                <span class="extra-heading-icon">🔥</span>
            </div>
            <div class="extra-tool-grid" id="popularToolsGrid"></div>
        </section>

        <section class="extra-section" id="recentToolsSection">
            <div class="extra-heading">
                <div>
                    <span class="extra-eyebrow">KALDIĞIN YERDEN DEVAM ET</span>
                    <h2>Son Kullandıkların</h2>
                    <p>En son kullandığın araçlara hızlıca ulaş.</p>
                </div>
                <span class="extra-heading-icon">🕘</span>
            </div>
            <div class="extra-tool-grid" id="recentToolsGrid"></div>
            <p class="extra-empty" id="recentEmpty">
                Henüz kullandığın bir araç yok. İlk aracını keşfet!
            </p>
        </section>

        <section class="extra-section" id="newToolsSection">
            <div class="extra-heading">
                <div>
                    <span class="extra-eyebrow">KEŞFET</span>
                    <h2>Araç Koleksiyonu</h2>
                    <p>TOOLIFY araçlarını tek bir yerde keşfet.</p>
                </div>
                <span class="extra-heading-icon">✨</span>
            </div>
            <div class="extra-tool-grid" id="collectionToolsGrid"></div>
        </section>

        <section class="toolbox-section" id="toolboxSection">
            <div class="toolbox-intro">
                <span class="extra-eyebrow">GELİŞMİŞ METİN İŞLEME</span>
                <h2>TOOLIFY Toolbox</h2>
                <p>Birden fazla metin işlemini tek ekranda uygula.</p>
            </div>

            <div class="toolbox-panel">
                <label for="toolboxInput">Metnini buraya yaz</label>
                <textarea id="toolboxInput"
                    placeholder="Düzenlemek istediğin metni buraya yapıştır..."
                    rows="7"></textarea>

                <div class="toolbox-options">
                    <label><input type="checkbox" id="tbTrim" checked> Gereksiz boşlukları temizle</label>
                    <label><input type="checkbox" id="tbBlank" checked> Boş satırları sil</label>
                    <label><input type="checkbox" id="tbDuplicate"> Tekrarlı satırları sil</label>
                    <label><input type="checkbox" id="tbSort"> Satırları alfabetik sırala</label>
                    <label><input type="checkbox" id="tbUniqueSpace"> Fazla boşlukları düzelt</label>
                </div>

                <div class="toolbox-actions">
                    <button class="toolbox-primary" id="toolboxRun">
                        <span>⚡</span> İşlemleri Uygula
                    </button>
                    <button class="toolbox-secondary" id="toolboxCopy">
                        Kopyala
                    </button>
                    <button class="toolbox-secondary" id="toolboxDownload">
                        TXT İndir
                    </button>
                    <button class="toolbox-secondary" id="toolboxClear">
                        Temizle
                    </button>
                </div>

                <div class="toolbox-result">
                    <div class="toolbox-result-heading">
                        <strong>Sonuç</strong>
                        <span id="toolboxStats">Henüz işlem yapılmadı</span>
                    </div>
                    <textarea id="toolboxOutput"
                        placeholder="İşlenmiş metnin burada görünecek..."
                        rows="7" readonly></textarea>
                </div>
            </div>
        </section>
    `;

    const toolsSection = grid.closest("section") || grid.parentElement;
    toolsSection.parentNode.insertBefore(extraSections, toolsSection);

    /* ---------- TOOL CARD HELPERS ---------- */

    function getCards() {
        return $$("#toolsGrid > *").filter(card =>
            card.nodeType === 1 &&
            card.offsetParent !== null
        );
    }

    function cleanClone(card) {
        const clone = card.cloneNode(true);

        clone.querySelectorAll("[id]").forEach(element => {
            element.removeAttribute("id");
        });

        clone.removeAttribute("id");
        clone.classList.add("extra-tool-card");

        clone.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            card.click();
        });

        clone.querySelectorAll("button").forEach(button => {
            button.addEventListener("click", event => {
                event.preventDefault();
                event.stopPropagation();
                card.click();
            });
        });

        return clone;
    }

    function renderExtraCards() {
        const cards = getCards();

        if (!cards.length) return;

        const popularGrid = $("#popularToolsGrid");
        const collectionGrid = $("#collectionToolsGrid");

        popularGrid.innerHTML = "";
        collectionGrid.innerHTML = "";

        cards.slice(0, 6).forEach(card => {
            popularGrid.appendChild(cleanClone(card));
        });

        cards.slice(-6).reverse().forEach(card => {
            collectionGrid.appendChild(cleanClone(card));
        });

        renderRecentCards();
    }

    /* ---------- RECENT TOOLS ---------- */

    function renderRecentCards() {
        const recentGrid = $("#recentToolsGrid");
        const empty = $("#recentEmpty");

        if (!recentGrid) return;

        recentGrid.innerHTML = "";

        const recent = storage.get("toolify_recent", []);
        const cards = getCards();

        const matched = recent.map(item => {
            if (typeof item !== "string") return null;

            return cards.find(card => {
                const id = card.dataset.id ||
                    card.getAttribute("data-tool") || "";

                return id === item ||
                    card.textContent.trim().includes(item);
            });
        }).filter(Boolean);

        [...new Set(matched)].slice(0, 6).forEach(card => {
            recentGrid.appendChild(cleanClone(card));
        });

        empty.style.display = matched.length ? "none" : "block";
    }

    /* ---------- COMMAND PALETTE ---------- */

    const commandPalette = document.createElement("div");
    commandPalette.id = "toolifyCommandPalette";

    commandPalette.innerHTML = `
        <div class="command-backdrop" id="commandBackdrop"></div>
        <div class="command-dialog">
            <div class="command-search">
                <span>⌕</span>
                <input id="commandSearch"
                    type="text"
                    placeholder="Bir araç ara...">
                <kbd>ESC</kbd>
            </div>
            <div class="command-results" id="commandResults"></div>
            <div class="command-footer">
                <span>↑ ↓ gezin</span>
                <span>ENTER seç</span>
                <span>ESC kapat</span>
            </div>
        </div>
    `;

    document.body.appendChild(commandPalette);

    let commandIndex = 0;
    let commandMatches = [];

    function openCommandPalette() {
        commandPalette.classList.add("active");
        $("#commandSearch").value = "";
        renderCommandResults("");
        setTimeout(() => $("#commandSearch").focus(), 50);
    }

    function closeCommandPalette() {
        commandPalette.classList.remove("active");
    }

    function renderCommandResults(query) {
        const results = $("#commandResults");
        const cards = getCards();

        commandMatches = cards.filter(card =>
            card.textContent.toLocaleLowerCase("tr")
                .includes(query.toLocaleLowerCase("tr"))
        ).slice(0, 12);

        commandIndex = 0;
        results.innerHTML = "";

        if (!commandMatches.length) {
            results.innerHTML = `
                <div class="command-empty">
                    Aradığın araç bulunamadı.
                </div>
            `;
            return;
        }

        commandMatches.forEach((card, index) => {
            const item = document.createElement("button");
            item.className = "command-item";
            item.type = "button";

            const title = card.querySelector("h3, h4, strong");

            item.innerHTML = `
                <span class="command-item-icon">⚡</span>
                <span>${escapeHTML(title?.textContent || card.textContent.trim().slice(0, 50))}</span>
                <kbd>↵</kbd>
            `;

            item.classList.toggle("selected", index === 0);

            item.addEventListener("click", () => {
                card.click();
                closeCommandPalette();
            });

            results.appendChild(item);
        });
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    $("#commandSearch").addEventListener("input", event => {
        renderCommandResults(event.target.value);
    });

    $("#commandBackdrop").addEventListener("click", closeCommandPalette);

    document.addEventListener("keydown", event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            openCommandPalette();
        }

        if (event.key === "Escape") {
            closeCommandPalette();
        }

        if (!commandPalette.classList.contains("active")) return;

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();

            const items = $$(".command-item", commandPalette);
            if (!items.length) return;

            commandIndex = event.key === "ArrowDown"
                ? (commandIndex + 1) % items.length
                : (commandIndex - 1 + items.length) % items.length;

            items.forEach((item, index) =>
                item.classList.toggle("selected", index === commandIndex)
            );
        }

        if (event.key === "Enter" && commandMatches[commandIndex]) {
            commandMatches[commandIndex].click();
            closeCommandPalette();
        }
    });

    /* ---------- TOOLBOX ---------- */

    const toolboxInput = $("#toolboxInput");
    const toolboxOutput = $("#toolboxOutput");
    const toolboxStats = $("#toolboxStats");

    $("#toolboxRun").addEventListener("click", () => {
        let text = toolboxInput.value;

        if ($("#tbTrim").checked) {
            text = text.split("\n").map(line => line.trim()).join("\n");
        }

        if ($("#tbUniqueSpace").checked) {
            text = text.replace(/[ \t]{2,}/g, " ");
        }

        let lines = text.split("\n");

        if ($("#tbBlank").checked) {
            lines = lines.filter(line => line.trim() !== "");
        }

        if ($("#tbDuplicate").checked) {
            lines = [...new Set(lines)];
        }

        if ($("#tbSort").checked) {
            lines.sort((a, b) =>
                a.localeCompare(b, "tr", { sensitivity: "base" })
            );
        }

        const result = lines.join("\n");
        toolboxOutput.value = result;

        const before = toolboxInput.value.length;
        const after = result.length;
        const words = result.trim()
            ? result.trim().split(/\s+/).length
            : 0;

        toolboxStats.textContent =
            `${words} kelime · ${after} karakter · ${before - after} karakter farkı`;

        showToolifyToast("Metin başarıyla düzenlendi!");
    });

    $("#toolboxCopy").addEventListener("click", async () => {
        if (!toolboxOutput.value) {
            showToolifyToast("Önce metin işlemi yapmalısın.");
            return;
        }

        try {
            await navigator.clipboard.writeText(toolboxOutput.value);
            showToolifyToast("Sonuç kopyalandı!");
        } catch {
            toolboxOutput.select();
            document.execCommand("copy");
            showToolifyToast("Sonuç kopyalandı!");
        }
    });

    $("#toolboxDownload").addEventListener("click", () => {
        if (!toolboxOutput.value) {
            showToolifyToast("İndirilecek metin bulunamadı.");
            return;
        }

        const blob = new Blob(
            [toolboxOutput.value],
            { type: "text/plain;charset=utf-8" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "toolify-sonuc.txt";
        link.click();

        URL.revokeObjectURL(url);
        showToolifyToast("Dosya indirildi!");
    });

    $("#toolboxClear").addEventListener("click", () => {
        toolboxInput.value = "";
        toolboxOutput.value = "";
        toolboxStats.textContent = "Henüz işlem yapılmadı";
    });

    /* ---------- TOAST ---------- */

    function showToolifyToast(message) {
        let toast = $("#toolifyExtraToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "toolifyExtraToast";
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.classList.add("visible");

        clearTimeout(toast._timer);

        toast._timer = setTimeout(() => {
            toast.classList.remove("visible");
        }, 2500);
    }

    /* ---------- SEARCH SHORTCUT ---------- */

    const searchInput = $("#searchInput");

    if (searchInput) {
        searchInput.addEventListener("keydown", event => {
            if (event.key === "Enter" && searchInput.value.trim()) {
                $("#tools")?.scrollIntoView({ behavior: "smooth" });
            }
        });
    }

    /* ---------- REFRESH DYNAMIC CARDS ---------- */

    let refreshTimer;

    const observer = new MutationObserver(() => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(renderExtraCards, 250);
    });

    observer.observe(grid, {
        childList: true,
        subtree: true
    });

    renderExtraCards();

    /* ---------- TOOLIFY KEYBOARD HINT ---------- */

    const hint = document.createElement("button");
    hint.type = "button";
    hint.className = "toolify-shortcut-hint";
    hint.innerHTML = `<kbd>Ctrl</kbd> + <kbd>K</kbd> <span>Ara</span>`;
    hint.addEventListener("click", openCommandPalette);
    document.body.appendChild(hint);

})();