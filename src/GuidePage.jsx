import { createContext, useContext, useEffect, useState } from 'react'

// The in-app guide (#/guide). Bilingual: friendly, layperson Indonesian
// (the default) and English (US). Every tool and parameter is explained
// with a short analogy and a practical tip, no unexplained jargon. UI
// labels stay in English in the studio, so each section names the English
// label it explains.
//
// All copy lives in data objects — one entry per section, with an `id`
// and an `en` variant — never in two copy-pasted components, so the two
// languages stay in sync. The language choice persists in localStorage
// under 'illust-alive.guide-lang'.

const LANG_KEY = 'illust-alive.guide-lang'

const TipLabelContext = createContext('Tips: ')

function Tip({ children }) {
  const label = useContext(TipLabelContext)
  return (
    <p className="rounded-md bg-rose-500/10 px-3 py-2 text-[13px] text-rose-100/90">
      <span className="font-semibold">{label}</span>
      {children}
    </p>
  )
}

function Section({ title, open, onToggle, children }) {
  return (
    <div className="border-b border-white/10 py-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left text-base font-semibold text-slate-100 select-none"
      >
        <span>{title}</span>
        <span
          aria-hidden="true"
          className={`text-sm text-slate-500 transition-transform ${open ? 'rotate-90' : ''}`}
        >
          ▸
        </span>
      </button>
      {open && (
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
          {children}
        </div>
      )}
    </div>
  )
}

// Page-level copy (title, intro, buttons) per language.
const CONTENT = {
  id: {
    back: '← Kembali ke Studio',
    title: 'Panduan illust-alive',
    tipLabel: 'Tips: ',
    intro: (
      <>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          illust-alive mengubah satu gambar diam menjadi animasi 2.5D yang
          hidup: rambutnya melambai tertiup angin, matanya berkedip, dan
          badannya bernapas pelan. Semuanya dikerjakan langsung di browser
          kamu — gambar tidak pernah diunggah ke server mana pun, jadi aman
          dan bisa dipakai offline. Kamu cukup memberi tahu aplikasi bagian
          mana yang boleh bergerak (dengan kuas dan titik mata), mengatur
          seberapa kuat gerakannya, lalu mengekspor hasilnya jadi video
          pendek.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          <span className="font-semibold text-slate-100">
            Cara pakai singkat:
          </span>{' '}
          1) buka gambar, 2) cat rambutnya dengan kuas Masker Rambut, 3)
          klik kedua mata untuk memasang titik mata, 4) atur gerakan di
          panel Animation, 5) ekspor jadi MP4. Selesai! Penjelasan lengkap
          tiap tombol dan pengatur ada di bawah ini — buka saja bagian yang
          kamu butuhkan.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          <span className="font-semibold text-slate-100">
            Mau langsung lihat hasilnya?
          </span>{' '}
          Tekan tombol <em>Try Sample</em> di layar awal: aplikasi akan
          memuat contoh Teto yang sudah jadi — masker rambutnya sudah dicat,
          titik matanya sudah terpasang, dan preset Override sudah aktif,
          jadi animasinya langsung bergerak tanpa kamu mengatur apa pun.
          Dari situ kamu bisa langsung mengekspor videonya, atau mengubah
          pengaturannya untuk bereksperimen.
        </p>
      </>
    ),
  },
  en: {
    back: '← Back to Studio',
    title: 'The illust-alive Guide',
    tipLabel: 'Tip: ',
    intro: (
      <>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          illust-alive turns one still image into a living 2.5D animation:
          its hair sways in the wind, its eyes blink, and its body breathes
          gently. Everything runs right in your browser — your image is
          never uploaded to any server, so it is safe and works offline. You
          simply tell the app which parts are allowed to move (with the
          brush and the eye points), set how strong the motion is, then
          export the result as a short video.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          <span className="font-semibold text-slate-100">
            The short version:
          </span>{' '}
          1) open an image, 2) paint the hair with the Hair Mask brush, 3)
          click both eyes to place the eye points, 4) adjust the motion in
          the Animation panel, 5) export as MP4. Done! Full explanations of
          every button and control are below — just open the part you need.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          <span className="font-semibold text-slate-100">
            Want to see the result right away?
          </span>{' '}
          Press the <em>Try Sample</em> button on the start screen: the app
          loads a ready-made Teto example — her hair mask already painted,
          her eye points already placed, and the Override preset already
          applied — so the animation is moving instantly, with nothing for
          you to set up. From there you can export a video right away, or
          tweak the controls and experiment.
        </p>
      </>
    ),
  },
}

// The template file example is identical in both languages — the JSON
// keys never change, only the explanation around it does.
const JSON_SAMPLE = `{
  "app": "illust-alive",
  "version": 1,
  "name": "Template Saya",
  "swayAmount": 0.042,
  "swaySpeed": 1.0,
  "gustAmount": 0.8,
  "breathAmount": 0.8,
  "blinkOn": true,
  "eyeRadius": 0.05
}`

// One entry per section; `title` and `body` each carry both languages.
const SECTIONS = [
  {
    id: 'hair-mask',
    defaultOpen: true,
    title: { id: 'Masker Rambut (Hair Mask)', en: 'Hair Mask' },
    body: {
      id: (
        <>
          <p>
            Masker rambut adalah "cat penanda" untuk memberi tahu aplikasi:
            bagian ini adalah rambut, bagian ini yang boleh bergoyang. Cara
            memakainya: pilih tombol <em>Brush</em>, lalu sapukan kuas di
            atas rambut pada gambar, seperti mewarnai dengan spidol. Area
            yang tercat akan tampak berwarna merah muda — itu normal, warna
            itu hanya penanda di layar dan tidak ikut terekspor ke video.
          </p>
          <p>
            Bayangkan rambut seperti pohon kelapa tertiup angin: pangkalnya
            (dekat kepala) hampir diam, ujungnya yang melambai paling jauh.
            Aplikasi meniru itu — cat yang paling atas dianggap "pangkal"
            dan cat paling bawah dianggap "ujung", jadi ujung rambut akan
            bergerak paling banyak dan sedikit terlambat mengikuti
            pangkalnya, persis rambut asli.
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
            Saklar <em>Show mask overlay</em> bisa dimatikan kalau warna
            merah mudanya mengganggu saat kamu memeriksa hasil.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            The hair mask is a "marker paint" that tells the app: this part
            is hair, this is the part that may sway. To use it, pick the{' '}
            <em>Brush</em> button, then sweep the brush over the hair in
            your image, like coloring with a marker. The painted area shows
            up pink — that is normal; the color is only an on-screen marker
            and is never exported into the video.
          </p>
          <p>
            Picture hair like a coconut tree in the wind: the base (near the
            head) barely moves, while the tips wave the farthest. The app
            copies that — the topmost paint counts as the "base" and the
            bottommost paint as the "tips", so the hair tips move the most
            and trail slightly behind the base, just like real hair.
          </p>
          <p>
            If you paint too much — onto the face, the clothes, or the
            background, say — those parts will sway along too and the result
            looks odd, like a melting face. That is fine, it is not a
            permanent mistake: clean it up with the Eraser, or press{' '}
            <em>Clear mask</em> to start from zero.
          </p>
          <Tip>
            Paint only the hair, and stop right before the hairline and the
            shoulders. You can turn off the <em>Show mask overlay</em>{' '}
            switch if the pink color gets in the way while you check the
            result.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'brush-size',
    title: { id: 'Ukuran Kuas (Brush Size)', en: 'Brush Size' },
    body: {
      id: (
        <>
          <p>
            Pengatur ini menentukan besar-kecilnya lingkaran kuas saat kamu
            mengecat masker. Kuas besar enak untuk menutupi rambut yang
            lebar dengan cepat; kuas kecil untuk tepi yang rapi di dekat
            wajah, telinga, atau pita rambut.
          </p>
          <Tip>
            Mulai dengan kuas besar untuk mengisi rambut, lalu kecilkan kuas
            untuk merapikan tepinya. Tombol − dan + di samping penggeser
            (slider) bisa dipakai untuk mengubah nilai sedikit demi sedikit
            dengan presisi.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            This control sets how big the brush circle is while you paint
            the mask. A large brush covers wide hair quickly; a small brush
            is for neat edges near the face, the ears, or a hair ribbon.
          </p>
          <Tip>
            Start with a large brush to fill in the hair, then shrink the
            brush to tidy up the edges. The − and + buttons beside the
            slider change the value in small, precise steps.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'eraser',
    title: { id: 'Penghapus (Eraser)', en: 'Eraser' },
    body: {
      id: (
        <>
          <p>
            Penghapus adalah kebalikan kuas: ia menghapus cat masker. Pilih
            tombol <em>Eraser</em>, lalu sapukan di area yang tidak sengaja
            tercat — misalnya cat yang bocor ke wajah atau ke latar
            belakang. Besar kecilnya penghapus mengikuti pengaturan Ukuran
            Kuas yang sama.
          </p>
          <Tip>
            Bocor sedikit itu wajar. Jangan panik dan jangan ulangi dari nol
            — rapikan saja pakai penghapus dengan kuas kecil.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            The eraser is the opposite of the brush: it removes mask paint.
            Pick the <em>Eraser</em> button, then sweep over any area that
            got painted by accident — paint that leaked onto the face or
            the background, for example. The eraser size follows the same
            Brush Size setting.
          </p>
          <Tip>
            A little leakage is normal. Do not panic and do not start over —
            just tidy it up with the eraser on a small brush.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'eye-points',
    title: { id: 'Titik Mata (Eye Points)', en: 'Eye Points' },
    body: {
      id: (
        <>
          <p>
            Titik mata adalah penanda kecil untuk memberi tahu aplikasi di
            mana letak mata karakter, supaya mata itu bisa berkedip. Cara
            memasangnya: pilih tombol <em>Eyes</em>, lalu klik tepat di
            tengah mata kiri dan mata kanan pada gambar. Akan muncul
            lingkaran biru bernomor 1 dan 2. Kalau posisinya kurang pas,
            seret saja lingkarannya dengan jari atau mouse.
          </p>
          <Tip>
            Pasang titiknya sedekat mungkin ke tengah-tengah mata. Kalau
            gambar aslinya matanya sudah terpejam (misalnya gambar karakter
            sedang tertawa dengan mata tertutup), lewati saja langkah ini —
            tidak ada yang perlu dipejamkan lagi. Lihat juga bagian Kedipan
            (Blink) di bawah.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            Eye points are small markers that tell the app where the
            character's eyes are, so those eyes can blink. To place them,
            pick the <em>Eyes</em> button, then click right in the center
            of the left eye and the right eye in the image. Blue numbered
            circles 1 and 2 appear. If a point lands slightly off, just
            drag the circle with your finger or mouse.
          </p>
          <Tip>
            Place each point as close to the center of the eye as you can.
            If the original artwork's eyes are already closed (for example,
            a character laughing with shut eyes), skip this step entirely —
            there is nothing left to close. See the Blink section below as
            well.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'eye-radius',
    title: { id: 'Radius Mata (Eye Radius)', en: 'Eye Radius' },
    body: {
      id: (
        <>
          <p>
            Radius mata adalah ukuran lingkaran di sekitar titik mata yang
            ikut "terpejam" saat berkedip. Bayangkan lingkaran tak terlihat
            di sekeliling mata: semua yang di dalam lingkaran itu akan
            terjepit ke tengah saat kedipan terjadi, meniru kelopak mata
            yang menutup.
          </p>
          <p>
            Radius terlalu kecil membuat kedipan nyaris tidak terlihat.
            Radius terlalu besar membuat alis dan pipi ikut tertarik,
            hasilnya seperti wajah yang meremang. Ukuran yang pas kira-kira
            sebesar mata itu sendiri, sedikit lebih besar dari bola matanya.
          </p>
          <Tip>
            Naikkan sedikit demi sedikit sambil menatap pratinjau (preview)
            saat mata berkedip. Kalau wajah di sekitar mata ikut bergerak,
            berarti radiusnya kebesaran.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            The eye radius is the size of the circle around an eye point
            that gets "closed" during a blink. Picture an invisible circle
            around the eye: everything inside it is squeezed toward the
            center when a blink happens, mimicking an eyelid shutting.
          </p>
          <p>
            Too small a radius makes the blink nearly invisible. Too large a
            radius pulls the eyebrows and cheeks along with it, making the
            face look squinted. The right size is roughly the size of the
            eye itself, a little larger than the eyeball.
          </p>
          <Tip>
            Raise it a little at a time while watching the preview blink.
            If the face around the eye moves too, the radius is too big.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'sway-amount',
    title: {
      id: 'Kekuatan Goyangan (Sway Amount)',
      en: 'Sway Amount',
    },
    body: {
      id: (
        <>
          <p>
            Ini pengatur "seberapa jauh" rambut melambai ke kiri-kanan.
            Nilai kecil membuat rambut bergerak halus dan elegan; nilai
            besar membuat rambut berkibar jauh seperti tertiup angin pantai.
          </p>
          <Tip>
            Naikkan perlahan. Goyangan yang terlalu kuat bisa membuat rambut
            terlihat seperti karet atau jeli. Untuk kebanyakan gambar, nilai
            di sepertiga sampai setengah penggeser sudah terasa hidup.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            This is the "how far" control: how far the hair swings left and
            right. A small value keeps the hair moving softly and elegantly;
            a large value makes it fly far, like hair in a beach wind.
          </p>
          <Tip>
            Raise it slowly. Sway that is too strong can make the hair look
            like rubber or jelly. For most images, a third to halfway up the
            slider already feels alive.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'sway-speed',
    title: {
      id: 'Kecepatan Goyangan (Sway Speed)',
      en: 'Sway Speed',
    },
    body: {
      id: (
        <>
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
        </>
      ),
      en: (
        <>
          <p>
            This is the "how fast" control: how quickly the hair swings.
            1.00× is normal speed. Below that, the motion is slow and
            sleepy — good for a calm mood. Above that, it is brisk and
            energetic. This control does not change how far the hair moves,
            only the tempo — like speeding up or slowing down a song
            without changing its notes.
          </p>
          <Tip>
            Pair a low speed with a small sway amount for a calm mood, or
            normal speed with a large sway for a cheerful, windy one.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'gust',
    title: { id: 'Hembusan Angin (Gust)', en: 'Gust' },
    body: {
      id: (
        <>
          <p>
            Angin asli tidak bertiup dengan kekuatan yang sama
            terus-menerus — kadang sepoi-sepoi, lalu tiba-tiba ada hembusan
            kencang, lalu reda lagi. Pengatur inilah yang meniru sifat itu.
            Nilai 0% berarti angin bertiup stabil dan rata dari awal sampai
            akhir. Nilai besar berarti goyangan rambut akan membesar dan
            mengecil sendiri mengikuti gelombang hembusan, seperti rumput di
            padang yang disapu angin lalu-lalang.
          </p>
          <Tip>
            Nilai sekitar 50–80% terasa paling alami. Kalau kamu ingin
            gerakan yang sangat terkontrol dan konsisten (misalnya untuk
            logo), turunkan ke 0%.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            Real wind does not blow at the same strength the whole time —
            sometimes it is a gentle breeze, then a strong gust suddenly
            arrives, then it calms down again. This control mimics that
            behavior. A value of 0% means the wind blows steadily and
            evenly from start to finish. A large value means the hair's
            sway grows and shrinks on its own, following waves of gusts,
            like grass in a field swept by passing wind.
          </p>
          <Tip>
            Around 50–80% feels the most natural. If you want very
            controlled, consistent motion (for a logo, for example), turn
            it down to 0%.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'breathing',
    title: { id: 'Napas (Breathing)', en: 'Breathing' },
    body: {
      id: (
        <>
          <p>
            Pengatur ini membuat seluruh gambar membesar dan mengecil
            sangat pelan, meniru tarikan napas manusia — dada yang
            naik-turun dengan tenang. Efeknya sengaja dibuat sangat halus:
            gambar tidak berpindah tempat, hanya "bernapas". 50% adalah
            kekuatan normal, 0% mematikannya, dan 100% adalah yang
            terkuat.
          </p>
          <Tip>
            Napas adalah efek yang seharusnya "terasa", bukan "terlihat".
            Kalau kamu bisa melihat gambarnya membesar-mengecil dengan
            jelas, kemungkinan nilainya terlalu tinggi.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            This control makes the whole image grow and shrink very
            slowly, imitating a person's breathing — a chest rising and
            falling calmly. The effect is deliberately very subtle: the
            image does not move around, it just "breathes". 50% is normal
            strength, 0% turns it off, and 100% is the strongest.
          </p>
          <Tip>
            Breathing is an effect you should feel, not see. If you can
            clearly watch the image growing and shrinking, the value is
            probably too high.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'blink',
    title: { id: 'Kedipan (Blink)', en: 'Blink' },
    body: {
      id: (
        <>
          <p>
            Saklar ini menyalakan atau mematikan kedipan mata. Saat menyala
            dan titik mata sudah dipasang, mata karakter akan berkedip
            sendiri setiap beberapa detik, seperti orang sungguhan.
            Kedipan inilah yang paling membuat gambar terasa "hidup" —
            gambar diam yang berkedip langsung terasa seperti seseorang.
          </p>
          <Tip>
            Kalau mata karakter di gambar aslinya sudah terpejam, jangan
            pasang titik mata dan biarkan saja — memaksakan kedipan pada
            mata yang tertutup hanya akan membuat area mata terlihat
            bergeser aneh. Hal yang sama berlaku kalau karakternya memakai
            kacamata hitam atau matanya tertutup rambut.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            This switch turns eye blinking on or off. When it is on and
            the eye points are placed, the character's eyes blink on their
            own every few seconds, just like a real person. Blinking is
            what makes an image feel "alive" the most — a still picture
            that blinks suddenly feels like someone.
          </p>
          <Tip>
            If the character's eyes are already closed in the original
            artwork, do not place eye points and just leave it — forcing a
            blink onto closed eyes only makes the eye area shift strangely.
            The same goes if the character wears sunglasses or their eyes
            are covered by hair.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'play-pause',
    title: {
      id: 'Tombol Play & Pause (Pratinjau)',
      en: 'The Play & Pause Buttons (Preview)',
    },
    body: {
      id: (
        <>
          <p>
            Tombol ini menghentikan dan melanjutkan animasi pratinjau di
            layar. Saat animasi berjalan, di samping tombol ada label hijau{' '}
            <em>PLAYING</em>; saat berhenti, labelnya berubah oranye{' '}
            <em>PAUSED</em> dan gambar membeku persis di frame itu —
            berguna untuk memeriksa detail, misalnya apakah tepi masker
            sudah rapi atau apakah radius mata sudah pas, tanpa gambarnya
            bergerak-gerak.
          </p>
          <Tip>
            Merasa animasinya "tidak bergerak"? Tenang, tombolnya tidak
            rusak. Goyangan rambut hanya terjadi di area yang sudah dicat
            dengan masker, dan napas memang sangat halus. Coba cat dulu
            rambutnya, naikkan Kekuatan Goyangan, dan bandingkan lagi —
            bedanya akan terlihat.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            These buttons stop and resume the preview animation on screen.
            While the animation runs, a green <em>PLAYING</em> label sits
            next to the button; when it is stopped, the label turns orange
            — <em>PAUSED</em> — and the picture freezes on that exact
            frame, which is handy for checking details such as whether the
            mask edges are tidy or the eye radius is right, without the
            picture moving around.
          </p>
          <Tip>
            Feel like the animation "is not moving"? Do not worry, the
            button is not broken. Hair only sways where you painted the
            mask, and breathing is very subtle. Paint the hair first, raise
            the Sway Amount, and compare again — you will see the
            difference.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'export',
    title: {
      id: 'Export: Durasi, MP4, dan WebM',
      en: 'Export: Length, MP4, and WebM',
    },
    body: {
      id: (
        <>
          <p>
            Setelah puas dengan pratinjau, tekan <em>Record clip</em> untuk
            menjadikan animasimu video. <em>Clip length</em> menentukan
            berapa detik video yang dibuat — 5 detik pas untuk stiker dan
            status, 10–15 detik pas untuk video pendek. Tombol − dan + di
            sampingnya mengubah durasi per 1 detik.
          </p>
          <p>
            Ada dua format video. <strong>MP4</strong> adalah pilihan utama:
            bisa diputar di mana saja dan langsung bisa dibagikan ke
            WhatsApp, TikTok, Threads, dan Instagram. MP4 dibuat bingkai
            demi bingkai dengan teliti, jadi setelah menekan tombol rekam
            kamu perlu menunggu beberapa detik. <strong>WebM</strong>{' '}
            adalah cadangan untuk browser yang tidak bisa membuat MP4 —
            format ini merekam pratinjau secara langsung (live), jadi
            biarkan tab ini tetap terbuka dan terlihat di layar selama
            perekaman.
          </p>
          <Tip>
            Selalu pilih MP4 kalau tombolnya tersedia. Hasil rekaman muncul
            sebagai tombol hijau <em>Download</em> di bawah tombol rekam.
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            When you are happy with the preview, press <em>Record clip</em>{' '}
            to turn your animation into a video. <em>Clip length</em> sets
            how many seconds of video are made — 5 seconds is great for
            stickers and statuses, 10–15 seconds for short videos. The −
            and + buttons beside it change the length one second at a time.
          </p>
          <p>
            There are two video formats. <strong>MP4</strong> is the main
            choice: it plays everywhere and can be shared straight to
            WhatsApp, TikTok, Threads, and Instagram. MP4 is built
            carefully frame by frame, so after pressing the record button
            you need to wait a few seconds. <strong>WebM</strong> is the
            backup for browsers that cannot make MP4 — this format records
            the preview live, so keep this tab open and visible on screen
            during recording.
          </p>
          <Tip>
            Always pick MP4 when the button is available. Your recording
            appears as a green <em>Download</em> button below the record
            button.
          </Tip>
        </>
      ),
    },
  },
  {
    id: 'template',
    title: { id: 'Template', en: 'Templates' },
    body: {
      id: (
        <>
          <p>
            Template adalah "resep" berisi semua pengaturan animasi
            sekaligus — kekuatan goyangan, kecepatan, hembusan, napas,
            kedipan, dan radius mata. Sekali klik, semua penggeser langsung
            berpindah ke nilai resep itu. Ada dua resep bawaan dari proyek
            nyata kami: <strong>Override — Teto</strong> yang lincah dan
            berangin, dan <strong>Lucky Bon Bon — Pomme</strong> yang lembut
            dan kalem. Setelah memakai template, kalau kamu menggeser satu
            pengatur saja secara manual, statusnya berubah menjadi{' '}
            <em>Custom</em> — artinya resepmu sudah dimodifikasi.
          </p>
          <p>
            Kamu juga bisa menyimpan resepmu sendiri: beri nama, lalu pilih{' '}
            <em>Download JSON</em> untuk menyimpannya sebagai file, atau{' '}
            <em>Copy JSON</em> untuk menyalinnya sebagai teks (tinggal
            tempel ke catatan atau kirim ke teman). Template yang kamu
            simpan juga otomatis tersimpan di daftar{' '}
            <em>Saved templates</em> di browser ini, jadi tidak hilang saat
            halaman ditutup. Untuk memakai template dari file atau teks,
            pakai tombol <em>Load from file</em> atau tempel teksnya ke
            kotak <em>Paste a template</em> lalu tekan{' '}
            <em>Apply pasted JSON</em>. Kalau teksnya salah atau kurang
            lengkap, aplikasi akan memberi tahu bagian mana yang kurang —
            tidak akan ada yang rusak.
          </p>
          <p>Bentuk file template itu seperti ini:</p>
          <pre className="overflow-x-auto rounded-md bg-black/40 p-3 font-mono text-xs leading-relaxed text-slate-200">
            {JSON_SAMPLE}
          </pre>
          <p>
            Artinya: <em>swayAmount</em> itu kekuatan goyangan (0 sampai
            0.06), <em>swaySpeed</em> kecepatan goyangan (0.2 sampai 2.5),{' '}
            <em>gustAmount</em> hembusan angin (0 sampai 1),{' '}
            <em>breathAmount</em> kekuatan napas (0 sampai 2),{' '}
            <em>blinkOn</em> kedipan menyala (true) atau mati (false), dan{' '}
            <em>eyeRadius</em> radius mata (0.015 sampai 0.12). Nilai yang
            di luar batas akan otomatis disesuaikan ke batas terdekat, jadi
            kamu bebas bereksperimen.
          </p>
          <Tip>
            Beri nama template yang menggambarkan rasa gerakannya, misalnya
            "Angin Sore" atau "Super Lincah" — jauh lebih gampang diingat
            daripada "Template 1".
          </Tip>
        </>
      ),
      en: (
        <>
          <p>
            A template is a "recipe" that holds all the animation settings
            at once — sway strength, speed, gusts, breathing, blinking,
            and eye radius. With one click, every slider jumps to the
            recipe's values. There are two built-in recipes from our real
            projects: <strong>Override — Teto</strong>, lively and windy,
            and <strong>Lucky Bon Bon — Pomme</strong>, soft and calm.
            After using a template, if you move even one control by hand,
            the status changes to <em>Custom</em> — meaning your recipe
            has been modified.
          </p>
          <p>
            You can also save your own recipe: give it a name, then choose{' '}
            <em>Download JSON</em> to save it as a file, or{' '}
            <em>Copy JSON</em> to copy it as text (just paste it into a
            note or send it to a friend). Templates you save are also
            stored automatically in this browser's <em>Saved templates</em>{' '}
            list, so they are still there when you come back. To use a
            template from a file or text, use the <em>Load from file</em>{' '}
            button, or paste the text into the <em>Paste a template</em>{' '}
            box and press <em>Apply pasted JSON</em>. If the text is wrong
            or incomplete, the app will tell you which part is missing —
            nothing will break.
          </p>
          <p>The template file looks like this:</p>
          <pre className="overflow-x-auto rounded-md bg-black/40 p-3 font-mono text-xs leading-relaxed text-slate-200">
            {JSON_SAMPLE}
          </pre>
          <p>
            Meaning: <em>swayAmount</em> is the sway strength (0 to 0.06),{' '}
            <em>swaySpeed</em> the sway speed (0.2 to 2.5),{' '}
            <em>gustAmount</em> the wind gusts (0 to 1),{' '}
            <em>breathAmount</em> the breathing strength (0 to 2),{' '}
            <em>blinkOn</em> blinking on (true) or off (false), and{' '}
            <em>eyeRadius</em> the eye radius (0.015 to 0.12). Values
            outside the limits are automatically adjusted to the nearest
            limit, so feel free to experiment.
          </p>
          <Tip>
            Name your templates after the feel of the motion, like "Evening
            Breeze" or "Super Lively" — much easier to remember than
            "Template 1".
          </Tip>
        </>
      ),
    },
  },
]

export default function GuidePage() {
  const [lang, setLang] = useState(() => {
    try {
      return window.localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'id'
    } catch {
      return 'id'
    }
  })
  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_KEY, lang)
    } catch {
      // Storage unavailable (private mode, etc.) — the toggle still works
      // for this visit, it just will not be remembered.
    }
  }, [lang])

  // Open/closed state lives here, keyed by section id, so it survives a
  // language switch (the component never remounts when the language
  // changes — only the strings do).
  const [openIds, setOpenIds] = useState(
    () => new Set(SECTIONS.filter((s) => s.defaultOpen).map((s) => s.id)),
  )
  const toggleSection = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const c = CONTENT[lang]
  const backCls =
    'inline-flex min-h-10 items-center rounded-md bg-white/10 px-3 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-white/20'

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a href="#/" className={backCls}>
          {c.back}
        </a>
        <div
          className="inline-flex rounded-full bg-white/10 p-1"
          role="group"
          aria-label="Language / Bahasa"
        >
          {[
            ['id', 'Bahasa Indonesia'],
            ['en', 'English (US)'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={lang === value}
              onClick={() => setLang(value)}
              className={`min-h-9 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                lang === value
                  ? 'bg-rose-500 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <h1 className="mt-5 text-2xl font-bold tracking-tight">{c.title}</h1>

      <TipLabelContext.Provider value={c.tipLabel}>
        {c.intro}

        <div className="mt-4">
          {SECTIONS.map((s) => (
            <Section
              key={s.id}
              title={s.title[lang]}
              open={openIds.has(s.id)}
              onToggle={() => toggleSection(s.id)}
            >
              {s.body[lang]}
            </Section>
          ))}
        </div>
      </TipLabelContext.Provider>

      <a
        href="#/"
        className="mt-6 inline-flex min-h-10 items-center rounded-md bg-rose-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-400"
      >
        {c.back}
      </a>
    </div>
  )
}
