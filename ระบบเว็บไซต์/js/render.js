import { el, safe, link, detail } from './database.js';
import { rich } from './richtext.js';
import { people, works } from './academic.js';


// ========================================
// 1. ตั้งค่าการแสดงผล
// ========================================

// หน้าที่มีช่องค้นหาและตัวกรองหมวดหมู่
const SEARCH_PAGES = [
    'knowledge',
    'news'
];

// หน้าที่แสดงข้อมูล 3 คอลัมน์
const THREE_COLUMN_PAGES = [
    'news',
    'publications'
];

// หน้าที่แสดงเนื้อหาฉบับเต็มทันที
const FULL_CONTENT_PAGES = [
    'about',
    'contact'
];

// หมวดหมู่ผลงานเผยแพร่และลำดับการแสดงผล
const PUBLICATION_CATEGORIES = [
    'ข่าวจีนศึกษา',
    'หนังสือที่จัดจำหน่าย'
];

// จำนวนคอลัมน์ของผลงานเผยแพร่
const PUBLICATION_COLUMNS = 4;


// ========================================
// 2. ระบบจำแนกหมวดหมู่ผลงานเผยแพร่
// ========================================

function getPublicationCategory(d) {

    const category = String(d.category || '').trim();

    // รวมชื่อหมวดหมู่ที่มีความหมายเดียวกัน
    if (
        category === 'ข่าวจีน' ||
        category === 'ข่าวจีนศึกษา'
    ) {
        return 'ข่าวจีนศึกษา';
    }

    if (
        category === 'หนังสือ' ||
        category === 'หนังสือโดยศูนย์' ||
        category === 'หนังสือโดยศูนย์จีนศึกษา'
    ) {
        return 'หนังสือที่จัดจำหน่าย';
    }

    return category || 'อื่น ๆ';
}


// ========================================
// 3. ระบบสร้างกล่องเนื้อหา
// ========================================

export function card(k, d, db, full = false) {

    const c = el(
        'article',
        '',
        'card' + (k === 'team' ? ' person' : '')
    );


    // รูปภาพและคำบรรยาย
    const imgs = d.images || (
        d.image
            ? [{ src: d.image, caption: d.image_caption }]
            : []
    );

    for (const raw of imgs) {

        const im = typeof raw === 'string'
            ? { src: raw }
            : raw;

        if (!safe(im.src)) continue;

        const f = el('figure');
        const i = el('img', '', 'media-image');

        i.src = safe(im.src);
        i.alt = im.alt || d.title || '';
        i.loading = 'lazy';

        f.append(i);

        if (im.caption) {
            f.append(el('figcaption', im.caption));
        }

        c.append(f);
    }


    // หมวดหมู่และวันที่
    const category = k === 'publications'
        ? getPublicationCategory(d)
        : d.category;

    c.append(
        el(
            'small',
            [category, d.date]
                .filter(Boolean)
                .join(' · ')
        )
    );


    // ชื่อเรื่อง
    const h = el('h3');

    h.append(
        !full && d.id
            ? link(d.title, detail(k, d.id))
            : el('span', d.title)
    );

    c.append(h);

    if (d.name_en) {
        c.append(el('p', d.name_en));
    }


    // ผู้เขียนและคณะผู้วิจัย
    const persons =
        k === 'knowledge'
            ? d.authors
            : k === 'research'
                ? d.researchers
                : k === 'publications' && category === 'หนังสือที่จัดจำหน่าย'
                    ? (d.authors || d.researchers)
                    : null;

    if (persons?.length) {

        const p = el(
            'p',
            k !== 'research'
                ? 'ผู้เขียน: '
                : 'คณะผู้วิจัย: '
        );

        p.append(people(persons, db.team));
        c.append(p);
    }


    // ====================================
    // แหล่งตีพิมพ์บทความออนไลน์
    // ====================================

    if (k === 'knowledge' && d.publication_id) {

        const pub = db.publications.find(
            p => p.id === d.publication_id
        );

        if (pub) {

            const p = el('p');

            if (full) {

                // หน้าอ่านบทความฉบับเต็ม
                if (pub.url && safe(pub.url)) {

                    p.append(
                        link(
                            'อ่านวารสารฉบับเต็ม (PDF)',
                            pub.url
                        )
                    );

                    p.append(
                        document.createTextNode(' ใน ')
                    );

                } else {

                    p.append(
                        document.createTextNode('เผยแพร่ใน ')
                    );
                }

                p.append(
                    el('strong', pub.title)
                );

                if (d.pages) {

                    p.append(
                        document.createTextNode(
                            ' หน้า ' + d.pages
                        )
                    );
                }

            } else {

                // หน้ารวมรายการบทความ
                p.append(
                    el(
                        'strong',
                        'เผยแพร่ใน ' + pub.title
                    )
                );
            }

            c.append(p);
        }
    }


    // คำอธิบายและประวัติ
    const isBook = k === 'publications' && category === 'หนังสือที่จัดจำหน่าย';

    if (isBook) {
        if (d.author_name) {
            c.append(el('p', 'ผู้เขียน: ' + d.author_name));
        }
        const source = String(d.description || '');
        const chars = Array.from(source.replace(/\s+/g, ' ').trim());
        const summary = typeof d.summary === 'string'
            ? d.summary
            : chars.slice(0, 120).join('') + (chars.length > 120 ? '…' : '');
        if (full && source) c.append(rich(source, d.footnotes));
        if (!full && summary) c.append(el('p', summary));

        if (typeof d.price === 'number' && Number.isFinite(d.price) && d.price >= 0) {
            const price = el('p');
            price.append(el('strong', 'ราคา ' + d.price.toLocaleString('th-TH') + ' บาท'));
            c.append(price);
        }
        if (d.order_url && safe(d.order_url)) {
            const order = link('สั่งซื้อหนังสือ', d.order_url);
            order.target = '_blank';
            order.rel = 'noopener noreferrer';
            order.style.cssText = 'display:block;text-align:center;background:var(--red);color:white;padding:8px 12px;border-radius:4px;text-decoration:none;margin:12px 0;';
            c.append(order);
        }
        if (!full && d.id) c.append(link('อ่านรายละเอียดเพิ่มเติม →', detail(k, d.id)));
    } else if (k !== 'team' || full) {

        c.append(
            rich(d.description, d.footnotes)
        );

    } else if (d.expertise) {

        c.append(
            el(
                'p',
                Array.isArray(d.expertise)
                    ? d.expertise.join(', ')
                    : d.expertise
            )
        );
    }


    // ====================================
    // บทความออนไลน์ฉบับเต็ม
    // ====================================

    if (full && k === 'knowledge' && d.body) {

        const r = rich(d.body, d.footnotes);

        const headings = [
            ...r.querySelectorAll('h2,h3,h4')
        ];


        // สารบัญอัตโนมัติ
        if (headings.length) {

            const toc = el('div', '', 'toc');

            toc.append(
                el('strong', 'สารบัญ')
            );

            const ul = el('ul');

            headings.forEach((h, i) => {

                h.id = 'section-' + (i + 1);

                const li = el('li');

                li.append(
                    link(h.textContent, '#' + h.id)
                );

                ul.append(li);
            });

            toc.append(ul);
            c.append(toc);
        }

        c.append(r);


        // เอกสารอ้างอิง
        if (d.references?.length) {

            c.append(
                el('h3', 'เอกสารอ้างอิง')
            );

            const ul = el('ul');

            d.references.forEach(x => {
                ul.append(el('li', x));
            });

            c.append(ul);
        }
    }


    // ====================================
    // หน้าประวัติบุคลากร
    // ====================================

    if (full && k === 'team') {

        if (d.email) {
            c.append(el('p', d.email));
        }

        c.append(works(d, db));
    }

    if (k === 'team' && !full && d.id) {

        c.append(
            link(
                'ดูประวัติและผลงาน →',
                detail(k, d.id)
            )
        );
    }


    // รายละเอียดงานวิจัย
    if (k === 'research') {
        if (d.title_en) c.append(el('p', d.title_en));
        const period = [d.start_date, d.end_date].filter(Boolean).join(' – ');
        if (period) c.append(el('p', 'ระยะเวลาดำเนินการ: ' + period));
        if (d.funding) c.append(el('p', 'แหล่งทุน: ' + d.funding));
        if (d.status === 'ongoing' && typeof d.progress === 'number' && Number.isFinite(d.progress)) {
            const percent = Math.max(0, Math.min(100, d.progress));
            const p = el('div', '', 'research-progress');
            const bar = el('progress');
            bar.max = 100;
            bar.value = percent;
            bar.setAttribute('aria-label', 'ความคืบหน้าโครงการ');
            p.append(el('strong', 'ความคืบหน้า: ' + percent + '%'), bar);
            c.append(p);
        }
        if (full) {
            if (d.objectives?.length) {
                const ol = el('ol');
                d.objectives.forEach(x => ol.append(el('li', x)));
                c.append(el('h3', 'วัตถุประสงค์'), ol);
            }
            if (d.timeline?.length) {
                const timeline = el('div', '', 'research-timeline');
                const labels = {completed: 'เสร็จสิ้น', ongoing: 'กำลังดำเนินการ', pending: 'ยังไม่เริ่ม'};
                for (const t of d.timeline) {
                    const status = Object.hasOwn(labels, t.status) ? t.status : 'pending';
                    const item = el('div', '', 'timeline-item ' + status);
                    item.append(el('small', t.date || ''), el('h4', t.title || ''), el('small', labels[status]));
                    if (t.description) item.append(rich(t.description));
                    timeline.append(item);
                }
                c.append(el('h3', 'เส้นเวลาการดำเนินงาน'), timeline);
            }
            for (const [title, content] of [['รายละเอียดโครงการ', d.body], ['ผลการวิจัย', d.results], ['บทคัดย่อภาษาไทย', d.abstract_th], ['บทคัดย่อภาษาอังกฤษ', d.abstract_en]]) {
                if (content) c.append(el('h3', title), rich(content, d.footnotes));
            }
            const files = (d.downloads || []).filter(x => x.file && safe(x.file));
            if (files.length) {
                const ul = el('ul');
                for (const file of files) {
                    const li = el('li');
                    li.append(link(file.title || 'ดาวน์โหลด', file.file));
                    ul.append(li);
                }
                c.append(el('h3', 'เอกสารเผยแพร่และดาวน์โหลด'), ul);
            }
        }
        if (d.updated) c.append(el('small', 'ปรับปรุงข้อมูลล่าสุด: ' + d.updated));
    }

    // เอกสารและเว็บไซต์ภายนอก
    if (d.url && safe(d.url)) {

        c.append(
            link(
                k === 'publications'
                    ? 'อ่านฉบับเต็ม (PDF)'
                    : 'เปิดเอกสาร / เว็บไซต์',
                d.url
            )
        );
    }


    // แผนที่ Google Maps
    if (
        d.map &&
        safe(d.map) &&
        new URL(safe(d.map)).hostname === 'www.google.com' &&
        new URL(safe(d.map)).pathname.startsWith('/maps/embed')
    ) {

        const f = el('iframe');

        f.src = safe(d.map);
        f.title = 'แผนที่';
        f.loading = 'lazy';

        c.append(f);
    }

    return c;
}


// ========================================
// 4. ระบบแสดงผลงานเผยแพร่แยกหมวดหมู่
// ========================================

// ========================================
// 4. ระบบผลงานเผยแพร่แยกหมวดและแบ่งหน้า
// ========================================

// จำนวนสิ่งพิมพ์ต่อหน้า
const PUBLICATION_PAGE_SIZE = 8;

function publicationList(app, data, db) {

    const categories = [
        ...PUBLICATION_CATEGORIES
    ];

    // เพิ่มหมวดหมู่ใหม่โดยอัตโนมัติ
    for (const d of data) {

        const category = getPublicationCategory(d);

        if (!categories.includes(category)) {
            categories.push(category);
        }
    }

    // สร้างแต่ละหมวดหมู่
    for (const category of categories) {

        const section = el(
            'section', '', 'publication-section'
        );

        const heading = el(
            'h2', category, 'publication-heading'
        );

        section.append(heading);

        const g = el('div', '', 'grid');

        g.style.setProperty(
            '--columns',
            PUBLICATION_COLUMNS
        );

        // คัดเลือกและเรียงสิ่งพิมพ์ใหม่ไปเก่า
        const items = data
            .filter(
                d => getPublicationCategory(d) === category
            )
            .sort(
                (a, b) =>
                    (b.date || String(b.year || ''))
                    .localeCompare(
                        a.date || String(a.year || '')
                    ) ||
                    Number(b.volume || 0) -
                    Number(a.volume || 0) ||
                    Number(b.issue || 0) -
                    Number(a.issue || 0)
            );

        // จำนวนหน้าทั้งหมด
        const totalPages = Math.max(
            1,
            Math.ceil(
                items.length / PUBLICATION_PAGE_SIZE
            )
        );

        // แต่ละหมวดมีหน้าปัจจุบันเป็นของตัวเอง
        let currentPage = 1;

        // พื้นที่แสดงจำนวนรายการ
        const info = el(
            'div', '', 'pagination-info'
        );

        // พื้นที่ปุ่มเปลี่ยนหน้า
        const pagination = el(
            'div', '', 'pagination'
        );

        section.append(g, info, pagination);
        app.append(section);


        // ====================================
        // ฟังก์ชันเปลี่ยนหน้า
        // ====================================

        function changePage(page) {

            if (page < 1 || page > totalPages) {
                return;
            }

            currentPage = page;

            update();

            heading.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }


        // ====================================
        // ฟังก์ชันสร้างปุ่ม
        // ====================================

        function pageButton(
            label,
            targetPage,
            disabled = false,
            active = false
        ) {

            const button = el('button', label);

            button.type = 'button';
            button.disabled = disabled;

            if (active) {

                button.classList.add('active');

                button.setAttribute(
                    'aria-current', 'page'
                );
            }

            button.onclick = () => {
                changePage(targetPage);
            };

            pagination.append(button);
        }


        // ====================================
        // แสดงสิ่งพิมพ์ในหน้าปัจจุบัน
        // ====================================

        function update() {

            g.replaceChildren();
            pagination.replaceChildren();
            info.textContent = '';

            if (!items.length) {

                g.append(
                    el('p', 'ยังไม่มีข้อมูล')
                );

                return;
            }

            const start =
                (currentPage - 1) *
                PUBLICATION_PAGE_SIZE;

            const end = Math.min(
                start + PUBLICATION_PAGE_SIZE,
                items.length
            );

            // แสดงเฉพาะรายการในหน้าปัจจุบัน
            for (const d of items.slice(start, end)) {

                g.append(
                    card('publications', d, db)
                );
            }

            // แสดงจำนวนรายการ
            info.textContent =
                'แสดงรายการที่ ' +
                (start + 1) +
                '–' +
                end +
                ' จากทั้งหมด ' +
                items.length +
                ' รายการ';

            // ไม่แสดงปุ่มถ้ามีเพียงหน้าเดียว
            if (totalPages <= 1) {
                return;
            }

            // ปุ่มหน้าแรก
            pageButton(
                '«',
                1,
                currentPage === 1
            );

            // ปุ่มหน้าก่อนหน้า
            pageButton(
                '‹',
                currentPage - 1,
                currentPage === 1
            );

            // แสดงเลขหน้าไม่เกิน 5 ปุ่ม
            const firstPage = Math.max(
                1,
                Math.min(
                    currentPage - 2,
                    totalPages - 4
                )
            );

            const lastPage = Math.min(
                totalPages,
                firstPage + 4
            );

            for (
                let p = firstPage;
                p <= lastPage;
                p++
            ) {

                pageButton(
                    String(p),
                    p,
                    false,
                    p === currentPage
                );
            }

            // ปุ่มหน้าถัดไป
            pageButton(
                '›',
                currentPage + 1,
                currentPage === totalPages
            );

            // ปุ่มหน้าสุดท้าย
            pageButton(
                '»',
                totalPages,
                currentPage === totalPages
            );
        }

        update();
    }
}

// ========================================
// 5. ระบบแสดงรายการข้อมูลทั่วไป
// ========================================

// ระบบแสดงงานวิจัยสองกรอบใหญ่
function researchList(app, data, db) {
    for (const [status, title] of [['ongoing', 'งานวิจัยที่กำลังดำเนินการ'], ['completed', 'งานวิจัยที่เสร็จสิ้นแล้ว']]) {
        const section = el('section', '', 'research-group');
        section.append(el('h2', title));
        const items = data.filter(d => d.status === status);
        if (!items.length) section.append(el('p', 'ยังไม่มีข้อมูลโครงการวิจัย'));
        for (const d of items) {
            const item = card('research', d, db);
            item.classList.add('research-card');
            section.append(item);
        }
        app.append(section);
    }
}

// ========================================
// ระบบหน้ารวมข่าวสารและกิจกรรม
// ========================================

const NEWS_PAGE_SIZE = 6;

function newsCard(d) {
    const c = el('article', '', 'card news-card');
    const href = d.id ? detail('news', d.id) : null;
    const cover = el(href ? 'a' : 'div', '', 'news-cover');
    if (href) {
        cover.href = href;
        cover.setAttribute('aria-label', d.title || 'อ่านข่าว');
    }
    const raw = d.images?.[0] || d.image;
    const im = typeof raw === 'string' ? { src: raw } : raw;
    if (im?.src && safe(im.src)) {
        const img = el('img');
        img.src = safe(im.src);
        img.alt = im.alt || d.title || '';
        img.loading = 'lazy';
        cover.append(img);
    } else {
        cover.append(el('span', 'ไม่มีรูปภาพ', 'news-placeholder'));
    }
    const h = el('h3');
    h.append(href ? link(d.title, href) : el('span', d.title));
    c.append(cover, h);
    return c;
}

function newsList(app, data) {
    const filters = el('div', '', 'filters');
    const q = el('input');
    q.placeholder = 'ค้นหาข้อมูล…';
    q.setAttribute('aria-label', 'ค้นหาข่าว');
    const s = el('select');
    s.setAttribute('aria-label', 'หมวดหมู่');
    for (const cat of ['', ...new Set(data.map(d => d.category).filter(Boolean))]) {
        const o = el('option', cat || 'ทุกหมวด');
        o.value = cat;
        s.append(o);
    }
    filters.append(q, s);
    const g = el('div', '', 'grid news-grid');
    const info = el('div', '', 'news-pagination-info');
    const pagination = el('div', '', 'news-pagination');
    pagination.setAttribute('aria-label', 'เปลี่ยนหน้าข่าว');
    app.append(filters, g, info, pagination);
    let currentPage = 1;

    function update() {
        const items = data.filter(d =>
            (!s.value || d.category === s.value) &&
            JSON.stringify(d).toLowerCase().includes(q.value.trim().toLowerCase())
        ).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const total = Math.max(1, Math.ceil(items.length / NEWS_PAGE_SIZE));
        currentPage = Math.min(currentPage, total);
        const start = (currentPage - 1) * NEWS_PAGE_SIZE;
        g.replaceChildren();
        pagination.replaceChildren();
        info.textContent = '';
        if (!items.length) {
            g.append(el('p', 'ยังไม่มีข้อมูล'));
            return;
        }
        for (const d of items.slice(start, start + NEWS_PAGE_SIZE)) g.append(newsCard(d));
        info.textContent = `แสดงข่าวที่ ${start + 1}–${Math.min(start + NEWS_PAGE_SIZE, items.length)} จากทั้งหมด ${items.length} ข่าว`;
        if (total <= 1) return;
        function button(label, page, disabled = false, active = false) {
            const b = el('button', label);
            b.type = 'button';
            b.disabled = disabled;
            if (active) {
                b.classList.add('active');
                b.setAttribute('aria-current', 'page');
            }
            b.onclick = () => {
                currentPage = page;
                update();
                filters.scrollIntoView({ behavior: 'smooth', block: 'start' });
            };
            pagination.append(b);
        }
        button('«', 1, currentPage === 1);
        button('‹', currentPage - 1, currentPage === 1);
        const first = Math.max(1, Math.min(currentPage - 2, total - 4));
        for (let p = first; p <= Math.min(total, first + 4); p++) {
            button(String(p), p, false, p === currentPage);
        }
        button('›', currentPage + 1, currentPage === total);
        button('»', total, currentPage === total);
    }
    q.oninput = s.onchange = () => { currentPage = 1; update(); };
    update();
}

export function list(app, k, data, db) {

    const id = new URLSearchParams(
        location.search
    ).get('id');


    // เปิดหน้ารายละเอียดเฉพาะรายการ
    if (id) {

        app.append(
            link(
                '← กลับไปยังรายการทั้งหมด',
                k + '.html'
            )
        );

        const d = data.find(
            x => String(x.id) === id
        );

        app.append(
            d
                ? card(k, d, db, true)
                : el('p', 'ไม่พบรายการ')
        );

        return;
    }


    // ====================================
    // หน้าผลงานเผยแพร่
    // ใช้ระบบแบ่งหมวดหมู่โดยเฉพาะ
    // ====================================

    if (k === 'news') {
        newsList(app, data);
        return;
    }

    if (k === 'publications') {

        publicationList(app, data, db);

        return;
    }


    if (k === 'research') {
        researchList(app, data, db);
        return;
    }

    // กำหนดจำนวนคอลัมน์
    const g = el('div', '', 'grid');

    g.style.setProperty(
        '--columns',
        THREE_COLUMN_PAGES.includes(k) ? 3 : 1
    );


    // สร้างช่องค้นหาและตัวกรอง
    const q = el('input');
    const s = el('select');

    q.placeholder = 'ค้นหาข้อมูล…';

    q.setAttribute('aria-label', 'ค้นหา');
    s.setAttribute('aria-label', 'หมวดหมู่');


    // สร้างรายการหมวดหมู่
    for (
        const cat of [
            '',
            ...new Set(
                data.map(x => x.category).filter(Boolean)
            )
        ]
    ) {

        const o = el(
            'option',
            cat || 'ทุกหมวด'
        );

        o.value = cat;
        s.append(o);
    }


    // แสดงช่องค้นหาเฉพาะหน้าที่กำหนด
    if (SEARCH_PAGES.includes(k)) {

        const f = el('div', '', 'filters');

        f.append(q, s);
        app.append(f);
    }

    app.append(g);


    // ====================================
    // ประมวลผลการค้นหาและแสดงข้อมูล
    // ====================================

    function update() {

        g.replaceChildren();

        const items = data.filter(d => {

            const names = (
                d.authors || d.researchers || []
            ).map(a =>

                db.team.find(t =>
                    t.id === (
                        typeof a === 'string'
                            ? a
                            : a.person_id
                    )
                )?.title || a.name || a

            ).join(' ');

            return (
                (!s.value || d.category === s.value) &&
                (JSON.stringify(d) + ' ' + names)
                    .toLowerCase()
                    .includes(q.value.toLowerCase())
            );
        });


        // แสดงรายการ
        items.forEach(d => {

            g.append(
                card(
                    k,
                    d,
                    db,
                    FULL_CONTENT_PAGES.includes(k)
                )
            );
        });


        // กรณียังไม่มีข้อมูล
        if (!items.length) {

            g.append(
                el('p', 'ยังไม่มีข้อมูล')
            );
        }
    }

    q.oninput = s.onchange = update;

    update();
}
