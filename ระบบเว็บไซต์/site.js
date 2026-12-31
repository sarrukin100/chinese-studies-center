
import {json,load,optional,el,link,safe} from './js/database.js';
import {card,list} from './js/render.js';

const app = document.querySelector('#app');
const page = document.body.dataset.page;

try {

    // โหลดการตั้งค่าเว็บไซต์
    const config = await json('ตั้งค่าเว็บไซต์/ตั้งค่าทั่วไป.json');

    // ==================================
    // หัวเว็บไซต์และโลโก้
    // ==================================

    const header = document.querySelector('#header');
    const brand = el('div','','site-brand');

    // แสดงโลโก้จากไฟล์ตั้งค่าทั่วไป
    if (config.logo && safe(config.logo)) {
        const logo = el('img','','site-logo');
        logo.src = safe(config.logo);
        logo.alt = config.name;
        brand.append(logo);
    }

    // ชื่อเว็บไซต์และหน่วยงาน
    const brandText = el('div','','site-brand-text');

    brandText.append(
        el('strong',config.name_en),
        el('div',config.name),
        el('div',config.organization)
    );

    brand.append(brandText);
    header.append(brand);

    // ==================================
    // เมนูนำทาง
    // ==================================

    for (const n of config.navigation.filter(n => n.enabled)) {
        const a = link(n.label,n.page+'.html');

        if (n.page === page) {
            a.setAttribute('aria-current','page');
        }

        document.querySelector('#nav').append(a);
    }

    // ==================================
    // ส่วนท้ายเว็บไซต์
    // ==================================

    document.querySelector('#footer').textContent = config.footer;

    app.replaceChildren();

    // ==================================
    // แบบฟอร์มส่งคำถามและส่งบทความ
    // ==================================

    if (['questions','submit'].includes(page)) {

        app.append(
            el('h2',page === 'questions'
                ? 'ส่งคำถามถึงศูนย์'
                : 'ส่งต้นฉบับเพื่อพิจารณา')
        );

        const u = safe(config.forms[page]);

        app.append(
            u
                ? link('เปิดแบบฟอร์ม',u)
                : el('p','ยังไม่เปิดรับข้อมูล กรุณาติดต่อศูนย์','notice')
        );

    } else {

        // ==================================
        // โหลดฐานข้อมูลที่เชื่อมโยงกัน
        // ==================================

        const keys = [
            'team',
            'research',
            'knowledge',
            'publications'
        ];

        const db = Object.fromEntries(
            await Promise.all(
                keys.map(async k => [k,await optional(k)])
            )
        );

        // ==================================
        // หน้าแรก
        // ==================================

        if (page === 'index') {

            for (const [k,t] of [
                ['news','ข่าวสารและกิจกรรมล่าสุด'],
                ['knowledge','บทความล่าสุด']
            ]) {

                app.append(el('h2',t));

                const g = el('div','','grid');

                g.style.setProperty('--columns',3);

                const items = (await optional(k))
                    .slice()
                    .sort((a,b) =>
                        (b.date || '').localeCompare(a.date || '')
                    )
                    .slice(0,config.latest);

                items.forEach(d => g.append(card(k,d,db)));

                if (!items.length) {
                    g.append(el('p','ยังไม่มีข้อมูล'));
                }

                app.append(g,link('ดูทั้งหมด',k+'.html'));
            }

        } else {

            // แสดงเนื้อหาของหน้าอื่น ๆ
            list(app,page,await load(page),db);

        }
    }

} catch (e) {

    app.replaceChildren(
        el('p','โหลดข้อมูลไม่สำเร็จ: '+e.message,'notice')
    );

}
