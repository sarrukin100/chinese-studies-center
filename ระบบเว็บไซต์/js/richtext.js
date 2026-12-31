import { el, safe } from './database.js';

let serial = 0;

export function rich(text, notes = {}) {

    const root = el('div', '', 'rich');
    const prefix = 'fn-' + (++serial) + '-';
    const used = new Map();

    let occurrence = 0;

    // ==========================================
    // ระบบจัดรูปแบบข้อความภายในบรรทัด
    // ==========================================

    function inline(parent, str, depth = 0) {

        if (depth > 8) {
            parent.append(document.createTextNode(str));
            return;
        }

        // รองรับตัวหนา ตัวเอียง พินอิน เชิงอรรถ และลิงก์
        const re = /(\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[\^([\w-]+)\]|\[([^\]\n]+)\]\(([^)\n]+)\)|\[py\]([\s\S]*?)\[\/py\])/g;

        let last = 0;

        for (const m of str.matchAll(re)) {

            parent.append(
                document.createTextNode(
                    str.slice(last, m.index)
                )
            );

            let n;

            // ตัวหนาและตัวเอียง
            if (m[2] || m[3] || m[4]) {

                n = el(m[4] ? 'em' : 'strong');

                if (m[2]) {
                    const em = el('em');
                    inline(em, m[2], depth + 1);
                    n.append(em);
                } else {
                    inline(n, m[3] || m[4], depth + 1);
                }

            // เชิงอรรถ
            } else if (m[5]) {

                const k = m[5];

                if (!Object.prototype.hasOwnProperty.call(notes, k)) {

                    n = el('span', m[0]);
                    n.title = 'ไม่พบเชิงอรรถ';

                } else {

                    n = el('sup');

                    const a = el('a', k);

                    a.href = '#' + prefix + k;
                    a.id = prefix + 'ref-' + (++occurrence);

                    if (!used.has(k)) {
                        used.set(k, []);
                    }

                    used.get(k).push(a.id);
                    n.append(a);
                }

            // ฟอนต์พินอิน
            } else if (m[8] !== undefined) {

                n = el('span', '', 'pinyin');
                inline(n, m[8], depth + 1);

            // ลิงก์
            } else {

                const url = safe(m[7]);

                n = el(url ? 'a' : 'span');

                inline(n, m[6], depth + 1);

                if (url) {
                    n.href = url;
                }
            }

            parent.append(n);

            last = m.index + m[0].length;
        }

        parent.append(
            document.createTextNode(str.slice(last))
        );
    }

    // ==========================================
    // ระบบประมวลผลเนื้อหาบทความ
    // ==========================================

    for (const part of String(text || '')
        .replace(/\r\n?/g, '\n')
        .split(/(\[note\][\s\S]*?\[\/note\])/g)) {

        if (!part.trim()) continue;

        // กล่องหมายเหตุ
        if (
            part.startsWith('[note]') &&
            part.endsWith('[/note]')
        ) {

            const n = el('aside', '', 'note');

            inline(n, part.slice(6, -7));

            root.append(n);

        } else {

            // แยกย่อหน้าโดยรักษาช่องว่างต้นย่อหน้า
            for (const para of part.split(/\n[ \t]*\n/)) {

                if (!para.trim()) continue;

                const lines = para.split('\n');

                const h = para.match(
                    /^(#{2,4}) +([^\n]+)$/
                );

                const bold = para.match(
                    /^\*\*([^*\n]+)\*\*$/
                );

                const image = para.match(
                    /^!\[([^\]]*)\]\(([^)]+)\)$/
                );

                const cells = l => l.trim()
                    .replace(/^\|/, '')
                    .replace(/\|$/, '')
                    .split('|')
                    .map(x => x.trim());

                // ==================================
                // รูปภาพ
                // ==================================

                if (image && safe(image[2])) {

                    const f = el('figure');

                    const im = el(
                        'img', '', 'media-image'
                    );

                    im.src = safe(image[2]);
                    im.alt = image[1];
                    im.loading = 'lazy';

                    f.append(im);

                    if (image[1]) {

                        const caption = el('figcaption');

                        inline(caption, image[1]);

                        f.append(caption);
                    }

                    root.append(f);

                // ==================================
                // ตาราง
                // ==================================

                } else if (
                    lines.length >= 2 &&
                    lines[0].includes('|') &&
                    cells(lines[1]).every(
                        x => /^:?-{3,}:?$/.test(x)
                    )
                ) {

                    const wrap = el(
                        'div', '', 'table-wrap'
                    );

                    const table = el('table');
                    const head = el('thead');
                    const hr = el('tr');

                    for (const x of cells(lines[0])) {

                        const th = el('th');

                        inline(th, x);

                        hr.append(th);
                    }

                    head.append(hr);
                    table.append(head);

                    const body = el('tbody');

                    for (const line of lines.slice(2)) {

                        const tr = el('tr');

                        for (const x of cells(line)) {

                            const td = el('td');

                            inline(td, x);

                            tr.append(td);
                        }

                        body.append(tr);
                    }

                    table.append(body);
                    wrap.append(table);
                    root.append(wrap);

                // ==================================
                // หัวข้อและสารบัญ
                // ==================================

                } else if (h || bold) {

                    const n = el(
                        h ? 'h' + h[1].length : 'h3'
                    );

                    inline(n, h ? h[2] : bold[1]);

                    root.append(n);

                // ==================================
                // รายการลำดับเลขและหัวข้อย่อย
                // ==================================

                } else if (
                    lines.every(
                        l => /^[-*] +/.test(l) ||
                             /^\d+\. +/.test(l)
                    )
                ) {

                    const n = el(
                        /^\d/.test(lines[0]) ? 'ol' : 'ul'
                    );

                    for (const l of lines) {

                        const li = el('li');

                        inline(
                            li,
                            l.replace(
                                /^(?:[-*]|\d+\.) +/,
                                ''
                            )
                        );

                        n.append(li);
                    }

                    root.append(n);

                // ==================================
                // ย่อหน้าข้อความทั่วไป
                // ==================================

                } else {

                    const n = el('p');

                    inline(n, para);

                    root.append(n);
                }
            }
        }
    }

    // ==========================================
    // ระบบสร้างเชิงอรรถท้ายบทความ
    // ==========================================

    if (used.size) {

        const section = el(
            'section', '', 'footnotes'
        );

        section.append(
            el('h4', 'เชิงอรรถ')
        );

        for (const [k, refs] of used) {

            const n = el('p');

            n.id = prefix + k;

            n.append(
                el('strong', k + '. ')
            );

            inline(n, String(notes[k]), 1);

            for (const [i, ref] of refs.entries()) {

                const a = el(
                    'a',
                    ' ↩' + (refs.length > 1 ? i + 1 : '')
                );

                a.href = '#' + ref;

                a.setAttribute(
                    'aria-label',
                    'กลับไปยังข้อความอ้างอิง'
                );

                n.append(a);
            }

            section.append(n);
        }

        root.append(section);
    }

    return root;
}
