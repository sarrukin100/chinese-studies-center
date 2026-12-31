import { el, safe, link, detail } from './database.js';
import { rich } from './richtext.js';
import { people, works } from './academic.js';


// ========================================
// 1. ตั้งค่าการแสดงผล
// ========================================

// หน้าที่มีช่องค้นหาและตัวกรองหมวดหมู่
const SEARCH_PAGES = [
    'research',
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
    'หนังสือโดยศูนย์จีนศึกษา'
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
        return 'หนังสือโดยศูนย์จีนศึกษา';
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
                : null;

    if (persons?.length) {

        const p = el(
            'p',
            k === 'knowledge'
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
    if (k !== 'team' || full) {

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

function publicationList(app, data, db) {

    // ใช้หมวดหมู่หลักที่กำหนดไว้
    const categories = [
        ...PUBLICATION_CATEGORIES
    ];

    // เพิ่มหมวดหมู่ใหม่จากฐานข้อมูลโดยอัตโนมัติ
    for (const d of data) {

        const category = getPublicationCategory(d);

        if (!categories.includes(category)) {
            categories.push(category);
        }
    }


    // สร้างพื้นที่แสดงผลของแต่ละหมวดหมู่
    for (const category of categories) {

        const section = el(
            'section',
            '',
            'publication-section'
        );

        // หัวข้อหมวดหมู่
        section.append(
            el(
                'h2',
                category,
                'publication-heading'
            )
        );


        // สร้างพื้นที่แสดงรายการ
        const g = el('div', '', 'grid');

        g.style.setProperty(
            '--columns',
            PUBLICATION_COLUMNS
        );


        // คัดเลือกสิ่งพิมพ์ในหมวดหมู่เดียวกัน
        // และเรียงจากใหม่ไปเก่า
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


        // แสดงสิ่งพิมพ์
        for (const d of items) {

            g.append(
                card('publications', d, db)
            );
        }


        // กรณียังไม่มีสิ่งพิมพ์ในหมวดหมู่
        if (!items.length) {

            g.append(
                el('p', 'ยังไม่มีข้อมูล')
            );
        }

        section.append(g);
        app.append(section);
    }
}


// ========================================
// 5. ระบบแสดงรายการข้อมูลทั่วไป
// ========================================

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

    if (k === 'publications') {

        publicationList(app, data, db);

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
