// The in-app guide (#/guide). Written in friendly, layperson Indonesian:
// every tool and parameter explained with a short analogy and a practical
// tip, no unexplained jargon. UI labels stay in English in the studio, so
// each section names the English label it explains.

function Section({ title, children, defaultOpen = false }) {
  return (
    <details
      open={defaultOpen}
      className="guide-details group border-b border-white/10 py-4"
    >
      <summary className="flex cursor-pointer items-center justify-between gap-3 text-base font-semibold text-slate-100 select-none">
        <span>{title}</span>
        <span
          aria-hidden="true"
          className="text-sm text-slate-500 transition-transform group-open:rotate-90"
        >
          ▸
        </span>
      </summary>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
        {children}
      </div>
    </details>
  )
}

function Tip({ children }) {
  return (
    <p className="rounded-md bg-rose-500/10 px-3 py-2 text-[13px] text-rose-100/90">
      <span className="font-semibold">Tips: </span>
      {children}
    </p>
  )
}

export default function GuidePage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <a
        href="#/"
        className="inline-flex min-h-10 items-center rounded-md bg-white/10 px-3 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-white/20"
      >
        ← Back to Studio
      </a>

      <h1 className="mt-5 text-2xl font-bold tracking-tight">
        Panduan illust-alive
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        illust-alive mengubah satu gambar diam menjadi animasi 2.5D yang
        hidup: rambutnya melambai tertiup angin, matanya berkedip, dan
        badannya bernapas pelan. Semuanya dikerjakan langsung di browser
        kamu — gambar tidak pernah diunggah ke server mana pun, jadi aman dan
        bisa dipakai offline. Kamu cukup memberi tahu aplikasi bagian mana
        yang boleh bergerak (dengan kuas dan titik mata), mengatur seberapa
        kuat gerakannya, lalu mengekspor hasilnya jadi video pendek.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        <span className="font-semibold text-slate-100">Cara pakai singkat:</span>{' '}
        1) buka gambar, 2) cat rambutnya dengan kuas Masker Rambut, 3) klik
        kedua mata untuk memasang titik mata, 4) atur gerakan di panel
        Animation, 5) ekspor jadi MP4. Selesai! Penjelasan lengkap tiap
        tombol dan pengatur ada di bawah ini — buka saja bagian yang kamu
        butuhkan.
      </p>

      <div className="mt-4">
        <Section title="Masker Rambut (Hair Mask)" defaultOpen>
          <p>
            Masker rambut adalah "cat penanda" untuk memberi tahu aplikasi:
            bagian ini adalah rambut, bagian ini yang boleh bergoyang. Cara
            memakainya: pilih tombol <em>Brush</em>, lalu sapukan kuas di atas
            rambut pada gambar, seperti mewarnai dengan spidol. Area yang
            tercat akan tampak berwarna merah muda — itu normal, warna itu
            hanya penanda di layar dan tidak ikut terekspor ke video.
          </p>
          <p>
            Bayangkan rambut seperti pohon kelapa tertiup angin: pangkalnya
            (dekat kepala) hampir diam, ujungnya yang melambai paling jauh.
            Aplikasi meniru itu — cat yang paling atas dianggap "pangkal" dan
            cat paling bawah dianggap "ujung", jadi ujung rambut akan bergerak
            paling banyak dan sedikit terlambat mengikuti pangkalnya, persis
            rambut asli.
          </p>
          <p>
            Kalau kamu mengecat terlalu banyak — misalnya sampai ke wajah,
            baju, atau latar — bagian itu ikut bergoyang juga dan hasilnya
            terlihat aneh, seperti wajah yang meleleh. Tidak apa-apa, itu
            bukan kesalahan permanen: bersihkan dengan Penghapus, atau tekan{' '}
            <em>Clear mask</em> untuk mulai dari nol.
          </p>
          <Tip>
            Cat rambutnya saja, berhenti tepat sebelum garis wajah dan bahu.
            Saklar <em>Show mask overlay</em> bisa dimatikan kalau warna merah
            mudanya mengganggu saat kamu memeriksa hasil.
          </Tip>
        </Section>

        <Section title="Ukuran Kuas (Brush Size)">
          <p>
            Pengatur ini menentukan besar-kecilnya lingkaran kuas saat kamu
            mengecat masker. Kuas besar enak untuk menutupi rambut yang lebar
            dengan cepat; kuas kecil untuk tepi yang rapi di dekat wajah,
            telinga, atau pita rambut.
          </p>
          <Tip>
            Mulai dengan kuas besar untuk mengisi rambut, lalu kecilkan kuas
            untuk merapikan tepinya. Tombol − dan + di samping penggeser
            (slider) bisa dipakai untuk mengubah nilai sedikit demi sedikit
            dengan presisi.
          </Tip>
        </Section>

        <Section title="Penghapus (Eraser)">
          <p>
            Penghapus adalah kebalikan kuas: ia menghapus cat masker. Pilih
            tombol <em>Eraser</em>, lalu sapukan di area yang tidak sengaja
            tercat — misalnya cat yang bocor ke wajah atau ke latar belakang.
            Besar kecilnya penghapus mengikuti pengaturan Ukuran Kuas yang
            sama.
          </p>
          <Tip>
            Bocor sedikit itu wajar. Jangan panik dan jangan ulangi dari nol —
            rapikan saja pakai penghapus dengan kuas kecil.
          </Tip>
        </Section>

        <Section title="Titik Mata (Eye Points)">
          <p>
            Titik mata adalah penanda kecil untuk memberi tahu aplikasi di
            mana letak mata karakter, supaya mata itu bisa berkedip. Cara
            memasangnya: pilih tombol <em>Eyes</em>, lalu klik tepat di tengah
            mata kiri dan mata kanan pada gambar. Akan muncul lingkaran biru
            bernomor 1 dan 2. Kalau posisinya kurang pas, seret saja
            lingkarannya dengan jari atau mouse.
          </p>
          <Tip>
            Pasang titiknya sedekat mungkin ke tengah-tengah mata. Kalau
            gambar aslinya matanya sudah terpejam (misalnya gambar karakter
            sedang tertawa dengan mata tertutup), lewati saja langkah ini —
            tidak ada yang perlu dipejamkan lagi. Lihat juga bagian Kedipan
            (Blink) di bawah.
          </Tip>
        </Section>

        <Section title="Radius Mata (Eye Radius)">
          <p>
            Radius mata adalah ukuran lingkaran di sekitar titik mata yang
            ikut "terpejam" saat berkedip. Bayangkan lingkaran tak terlihat di
            sekeliling mata: semua yang di dalam lingkaran itu akan terjepit
            ke tengah saat kedipan terjadi, meniru kelopak mata yang menutup.
          </p>
          <p>
            Radius terlalu kecil membuat kedipan nyaris tidak terlihat. Radius
            terlalu besar membuat alis dan pipi ikut tertarik, hasilnya
            seperti wajah yang meremang. Ukuran yang pas kira-kira sebesar
            mata itu sendiri, sedikit lebih besar dari bola matanya.
          </p>
          <Tip>
            Naikkan sedikit demi sedikit sambil menatap pratinjau (preview)
            saat mata berkedip. Kalau wajah di sekitar mata ikut bergerak,
            berarti radiusnya kebesaran.
          </Tip>
        </Section>

        <Section title="Kekuatan Goyangan (Sway Amount)">
          <p>
            Ini pengatur "seberapa jauh" rambut melambai ke kiri-kanan. Nilai
            kecil membuat rambut bergerak halus dan elegan; nilai besar
            membuat rambut berkibar jauh seperti tertiup angin pantai.
          </p>
          <Tip>
            Naikkan perlahan. Goyangan yang terlalu kuat bisa membuat rambut
            terlihat seperti karet atau jeli. Untuk kebanyakan gambar, nilai
            di sepertiga sampai setengah penggeser sudah terasa hidup.
          </Tip>
        </Section>

        <Section title="Kecepatan Goyangan (Sway Speed)">
          <p>
            Ini pengatur "seberapa cepat" rambut melambai. 1.00× adalah
            kecepatan normal. Di bawah itu gerakannya lambat dan mengantuk —
            cocok untuk suasana tenang. Di atas itu gerakannya gesit dan
            bersemangat. Pengatur ini tidak mengubah seberapa jauh rambut
            bergerak, hanya temponya, seperti mempercepat atau memperlambat
            lagu tanpa mengubah nadanya.
          </p>
          <Tip>
            Gabungkan kecepatan rendah dengan kekuatan goyangan kecil untuk
            suasana kalem, atau kecepatan normal dengan goyangan besar untuk
            suasana ceria dan berangin.
          </Tip>
        </Section>

        <Section title="Hembusan Angin (Gust)">
          <p>
            Angin asli tidak bertiup dengan kekuatan yang sama terus-menerus
            — kadang sepoi-sepoi, lalu tiba-tiba ada hembusan kencang,
            lalu reda lagi. Pengatur inilah yang meniru sifat itu. Nilai 0%
            berarti angin bertiup stabil dan rata dari awal sampai akhir.
            Nilai besar berarti goyangan rambut akan membesar dan mengecil
            sendiri mengikuti gelombang hembusan, seperti rumput di padang
            yang disapu angin lalu-lalang.
          </p>
          <Tip>
            Nilai sekitar 50–80% terasa paling alami. Kalau kamu ingin gerakan
            yang sangat terkontrol dan konsisten (misalnya untuk logo),
            turunkan ke 0%.
          </Tip>
        </Section>

        <Section title="Napas (Breathing)">
          <p>
            Pengatur ini membuat seluruh gambar membesar dan mengecil sangat
            pelan, meniru tarikan napas manusia — dada yang naik-turun dengan
            tenang. Efeknya sengaja dibuat sangat halus: gambar tidak
            berpindah tempat, hanya "bernapas". 50% adalah kekuatan normal,
            0% mematikannya, dan 100% adalah yang terkuat.
          </p>
          <Tip>
            Napas adalah efek yang seharusnya "terasa", bukan "terlihat".
            Kalau kamu bisa melihat gambarnya membesar-mengecil dengan jelas,
            kemungkinan nilainya terlalu tinggi.
          </Tip>
        </Section>

        <Section title="Kedipan (Blink)">
          <p>
            Saklar ini menyalakan atau mematikan kedipan mata. Saat menyala
            dan titik mata sudah dipasang, mata karakter akan berkedip sendiri
            setiap beberapa detik, seperti orang sungguhan. Kedipan inilah
            yang paling membuat gambar terasa "hidup" — gambar diam yang
            berkedip langsung terasa seperti seseorang.
          </p>
          <Tip>
            Kalau mata karakter di gambar aslinya sudah terpejam, jangan
            pasang titik mata dan biarkan saja — memaksakan kedipan pada mata
            yang tertutup hanya akan membuat area mata terlihat bergeser aneh.
            Hal yang sama berlaku kalau karakternya memakai kacamata hitam
            atau matanya tertutup rambut.
          </Tip>
        </Section>

        <Section title="Tombol Play & Pause (Pratinjau)">
          <p>
            Tombol ini menghentikan dan melanjutkan animasi pratinjau di
            layar. Saat animasi berjalan, di samping tombol ada label hijau{' '}
            <em>PLAYING</em>; saat berhenti, labelnya berubah oranye{' '}
            <em>PAUSED</em> dan gambar membeku persis di frame itu — berguna
            untuk memeriksa detail, misalnya apakah tepi masker sudah rapi
            atau apakah radius mata sudah pas, tanpa gambarnya bergerak-gerak.
          </p>
          <Tip>
            Merasa animasinya "tidak bergerak"? Tenang, tombolnya tidak rusak.
            Goyangan rambut hanya terjadi di area yang sudah dicat dengan
            masker, dan napas memang sangat halus. Coba cat dulu rambutnya,
            naikkan Kekuatan Goyangan, dan bandingkan lagi — bedanya akan
            terlihat.
          </Tip>
        </Section>

        <Section title="Export: Durasi, MP4, dan WebM">
          <p>
            Setelah puas dengan pratinjau, tekan <em>Record clip</em> untuk
            menjadikan animasimu video. <em>Clip length</em> menentukan berapa
            detik video yang dibuat — 5 detik pas untuk stiker dan status,
            10–15 detik pas untuk video pendek. Tombol − dan + di sampingnya
            mengubah durasi per 1 detik.
          </p>
          <p>
            Ada dua format video. <strong>MP4</strong> adalah pilihan utama:
            bisa diputar di mana saja dan langsung bisa dibagikan ke
            WhatsApp, TikTok, Threads, dan Instagram. MP4 dibuat bingkai demi
            bingkai dengan teliti, jadi setelah menekan tombol rekam kamu
            perlu menunggu beberapa detik. <strong>WebM</strong> adalah
            cadangan untuk browser yang tidak bisa membuat MP4 — format ini
            merekam pratinjau secara langsung (live), jadi biarkan tab ini
            tetap terbuka dan terlihat di layar selama perekaman.
          </p>
          <Tip>
            Selalu pilih MP4 kalau tombolnya tersedia. Hasil rekaman muncul
            sebagai tombol hijau <em>Download</em> di bawah tombol rekam.
          </Tip>
        </Section>

        <Section title="Template">
          <p>
            Template adalah "resep" berisi semua pengaturan animasi sekaligus
            — kekuatan goyangan, kecepatan, hembusan, napas, kedipan, dan
            radius mata. Sekali klik, semua penggeser langsung berpindah ke
            nilai resep itu. Ada dua resep bawaan dari proyek nyata kami:{' '}
            <strong>Override — Teto</strong> yang lincah dan berangin, dan{' '}
            <strong>Lucky Bon Bon — Pomme</strong> yang lembut dan kalem.
            Setelah memakai template, kalau kamu menggeser satu pengatur saja
            secara manual, statusnya berubah menjadi <em>Custom</em> — artinya
            resepmu sudah dimodifikasi.
          </p>
          <p>
            Kamu juga bisa menyimpan resepmu sendiri: beri nama, lalu pilih{' '}
            <em>Download JSON</em> untuk menyimpannya sebagai file, atau{' '}
            <em>Copy JSON</em> untuk menyalinnya sebagai teks (tinggal tempel
            ke catatan atau kirim ke teman). Template yang kamu simpan juga
            otomatis tersimpan di daftar <em>Saved templates</em> di browser
            ini, jadi tidak hilang saat halaman ditutup. Untuk memakai
            template dari file atau teks, pakai tombol <em>Load from file</em>{' '}
            atau tempel teksnya ke kotak <em>Paste a template</em> lalu tekan{' '}
            <em>Apply pasted JSON</em>. Kalau teksnya salah atau kurang
            lengkap, aplikasi akan memberi tahu bagian mana yang kurang —
            tidak akan ada yang rusak.
          </p>
          <p>Bentuk file template itu seperti ini:</p>
          <pre className="overflow-x-auto rounded-md bg-black/40 p-3 font-mono text-xs leading-relaxed text-slate-200">
{`{
  "app": "illust-alive",
  "version": 1,
  "name": "Template Saya",
  "swayAmount": 0.042,
  "swaySpeed": 1.0,
  "gustAmount": 0.8,
  "breathAmount": 0.8,
  "blinkOn": true,
  "eyeRadius": 0.05
}`}
          </pre>
          <p>
            Artinya: <em>swayAmount</em> itu kekuatan goyangan (0 sampai
            0.06), <em>swaySpeed</em> kecepatan goyangan (0.2 sampai 2.5),{' '}
            <em>gustAmount</em> hembusan angin (0 sampai 1),{' '}
            <em>breathAmount</em> kekuatan napas (0 sampai 2),{' '}
            <em>blinkOn</em> kedipan menyala (true) atau mati (false), dan{' '}
            <em>eyeRadius</em> radius mata (0.015 sampai 0.12). Nilai yang di
            luar batas akan otomatis disesuaikan ke batas terdekat, jadi kamu
            bebas bereksperimen.
          </p>
          <Tip>
            Beri nama template yang menggambarkan rasa gerakannya, misalnya
            "Angin Sore" atau "Super Lincah" — jauh lebih gampang diingat
            daripada "Template 1".
          </Tip>
        </Section>
      </div>

      <a
        href="#/"
        className="mt-6 inline-flex min-h-10 items-center rounded-md bg-rose-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-400"
      >
        ← Back to Studio
      </a>
    </div>
  )
}
