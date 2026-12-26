/* Гидростатика, § 21. Схемы строятся из тех же величин, что и показания. */
(() => {
  'use strict';
  const cm = n => n / 100, g = 9.81, rho = 1000;
  const fmt = (x, digits = 1) => x.toFixed(digits).replace('.', ',');
  const tex = (s, ...args) => Hydro.rich(String.raw(s, ...args));
  const paragraph = (s, ...args) => '<p>' + tex(s, ...args) + '</p>';
  const equation = (s, ...args) => '<div class="fl-eq">' + tex(s, ...args) + '</div>';
  const pink = '#ff80b3', cyan = '#72eced', gold = '#ffce72', ink = '#efe5f1';
  const path = (d, color, width = 1, attrs = '') =>
    `<path d="${d}" stroke="${color}" stroke-width="${width}" ${attrs}/>`;
  const mark = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const caption = (x, y, str, color = ink, anchor = 'middle') =>
    `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}">${str}</text>`;
  function frame(id, title, content) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 360" role="img" aria-label="${title}">
      <defs>
        <linearGradient id="${id}-water" x2="0" y2="1">
          <stop stop-color="#49e4df" stop-opacity=".49"/>
          <stop offset=".62" stop-color="#1789b6" stop-opacity=".44"/>
          <stop offset="1" stop-color="#4c448d" stop-opacity=".47"/>
        </linearGradient>
        <pattern id="${id}-dots" width="17" height="17" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r=".95" fill="#eefaff" opacity=".17"/>
        </pattern>
      </defs>
      <rect width="440" height="360" fill="url(#${id}-dots)"/>${content}
    </svg>`;
  }
  function experiment(root, {intro, controls, actions, draw, solution, source}) {
    root.innerHTML = `<div class="fl-lab">
      <div class="fl-question">${intro}</div>
      <div class="fl-panel">
        <figure><div class="fl-view"></div><figcaption></figcaption></figure>
        <div class="fl-tools">
          ${controls.map(([key, title, min, max, step, initial]) =>
            `<label>${title}<span class="fl-value" aria-hidden="true"></span>
              <input type="range" aria-label="${title}" name="${key}" min="${min}" max="${max}" step="${step}" value="${initial}">
            </label>`).join('')}
          <div class="fl-actions">${actions.map(([title]) => `<button type="button">${title}</button>`).join('')}</div>
          <dl aria-live="polite"></dl>
        </div>
      </div>
      <p class="fl-read"></p>
      <details><summary>Решение</summary>${solution}</details>
      <div class="fl-credit">Механика сплошных сред в задачах · под ред. М. Э. Эглит · ${source}</div>
    </div>`;
    const find = selector => root.querySelector('.fl-lab ' + selector);
    const inputs = controls.map(([key]) => find(`input[name="${key}"]`));
    function update() {
      const values = {};
      controls.forEach(([key,,,,,, unit, digits], i) => {
        const input = inputs[i];
        const x = values[key] = Number(input.value);
        const text = fmt(x, digits) + (unit === '°' ? '' : ' ') + unit;
        input.previousElementSibling.textContent = text;
        input.setAttribute('aria-valuetext', text);
      });
      const {view, legend, rows, note} = draw(values);
      find('.fl-view').innerHTML = view;
      find('figcaption').innerHTML = legend;
      find('dl').innerHTML = rows.map(([title, value]) =>
        `<div><dt>${title}</dt><dd>${value}</dd></div>`).join('');
      find('.fl-read').textContent = note;
    }
    inputs.forEach(input => input.addEventListener('input', update));
    root.querySelectorAll('.fl-actions button').forEach((button, i) => {
      button.addEventListener('click', () => {
        const preset = actions[i][1];
        inputs.forEach(input => {
          if (input.name in preset) input.value = preset[input.name];
        });
        update();
      });
    });
    update();
  }

  // Высоты в см, давление в Па. Отрицательную часть параболоида отсекает дно.
  function vessel({omega, H, r}) {
    const a = 12, delta = 100 * (omega * cm(a)) ** 2 / (4 * g);
    const dry = delta > H;
    const r0 = dry ? a * Math.sqrt(1 - Math.sqrt(H / delta)) : 0;
    const origin = dry ? -2 * delta * (r0 / a) ** 2 : H - delta;
    const h = x => Math.max(0, origin + 2 * delta * (x / a) ** 2);
    const pressure = rho * g * cm(h(r));
    const load = rho * g * cm(H) * Math.PI * cm(a) ** 2;
    const critical = 2 * Math.sqrt(g * cm(H)) / cm(a);
    const scale = 12, floor = 297, x = radius => 220 + radius * scale;
    const y = radius => floor - h(radius) * scale;
    const sensor = x(r), oldLevel = floor - H * scale;
    // Квадратичные кривые Безье точно воспроизводят свободную поверхность.
    const piece = (u, v) => {
      const m = (u + v) / 2, controlY = 2 * y(m) - (y(u) + y(v)) / 2;
      return `M${x(u)} ${y(u)}Q${x(m)} ${controlY} ${x(v)} ${y(v)}`;
    };
    const left = piece(-a, -r0), right = piece(r0, a);
    const area = left + `V${floor}H76Z` + right + `V${floor}H${x(r0)}Z`;
    const ticks = Array.from({length: 21}, (_, i) => {
      const yy = floor - i * scale;
      return path(`M372 ${yy}h${i % 5 ? 5 : 12}`, ink, 1.3) +
        (i % 5 ? '' : caption(392, yy + 7, i, ink, 'start'));
    }).join('');
    const profile = Array.from({length: 23}, (_, i) => {
      const radius = i - 11;
      return path(`M${x(radius)} 305v${1.5 * h(radius)}`, cyan, 4, 'opacity=".72"');
    }).join('');
    const spin = omega > 0 ? path('M255 19C321 46 147 49 174 20Q180 14 194 14', gold, 3) +
      path('M184 8L195 14L184 22', gold, 3) + caption(220, 25, 'Ω', gold) : caption(220, 27, 'Ω = 0', gold);
    return {
      view: frame('fl-vessel', 'Разрез сосуда. У оси ' + fmt(h(0)) + ' см, у стенки ' + fmt(h(a)) + ' см.', `
        ${path('M220 48V297', ink, 1.3, 'opacity=".57" stroke-dasharray="5 6"')}
        ${spin}${ticks}${caption(399, 30, 'см')}
        <path d="${area}" fill="url(#fl-vessel-water)"/>
        ${path(left + right, cyan, 9, 'opacity=".13"')}${path(left + right, cyan, 3)}
        ${path(`M50 ${oldLevel}H364`, gold, 1.9, 'stroke-dasharray="7 7"')}
        ${caption(33, oldLevel + 7, 'H', gold)}
        ${path('M76 32V297H364V32', ink, 3.5)}
        ${dry ? path(`M${x(-r0)} 297H${x(r0)}`, gold, 4) : ''}
        ${profile}
        ${path(`M${sensor} ${y(r)}V297`, pink, 2.6, 'stroke-dasharray="4 4"')}
        ${mark(sensor, y(r), 4, pink)}${mark(sensor, floor, 8, '#26132c')}${mark(sensor, floor, 5, pink)}
        ${caption(35, 323, 'Δp', cyan)}
        ${caption(sensor, 352, 'r', pink)}
      `),
      legend: '<span>H</span> — уровень в покое. <i>Розовая точка</i> на дне — датчик. Длина бирюзовых штрихов под дном пропорциональна избытку давления.',
      rows: [
        ['Высота у оси', fmt(h(0)) + ' см'],
        ['У стенки', fmt(h(a)) + ' см'],
        ['На дне Δp', fmt(pressure, 0) + ' Па'],
        ['Нагрузка сверх атмосферной', fmt(load, 2) + ' Н']
      ],
      note: (dry
        ? 'В центре открылся сухой круг радиусом ' + fmt(r0) + ' см. ' +
          (r <= r0 ? 'Датчик в воздухе и показывает ноль. ' : 'Датчик еще под водой. ')
        : 'При скорости ' + fmt(critical, 2) + ' рад/с поверхность коснется дна в центре. ') +
        'При неизменном объеме воды нагрузка на дно остается той же.'
    };
  }
  window.FluidLabA = function(root) {
    experiment(root, {
      intro: paragraph`Вода в открытом цилиндре радиуса $a=12$ см вращается вместе с ним как одно целое. До раскрутки глубина была $H$. Как меняются форма поверхности и давление? Изменится ли сила давления на дно? Стенки достаточно высоки, вода не переливается.`,
      controls: [
        ['omega', 'Угловая скорость Ω', 0, 18, 0.1, 11, 'рад/с', 1],
        ['H', 'Глубина H', 3, 9, 0.5, 6, 'см', 1],
        ['r', 'От оси до датчика r', 0, 12, 0.5, 9, 'см', 1]
      ],
      actions: [['В покое', {omega: 0}], ['Сухой центр', {omega: 18, r: 0}], ['Сбросить', {omega: 11, H: 6, r: 9}]],
      draw: vessel,
      solution:
        paragraph`Отсчитываем $z$ от дна вверх, $r$ от оси. Во вращающейся системе вода покоится. Давление растет наружу и вниз.` +
        equation`$\dfrac{\partial p}{\partial r}=\rho\Omega^2r,\qquad \dfrac{\partial p}{\partial z}=-\rho g$` +
        paragraph`На поверхности $p=p_a$. Поэтому ее высота меняется по параболе. Обозначим $d=\Omega^2a^2/(4g)$. Средняя по площади дна высота равна $H$. Пока $d\le H$, вода покрывает дно вплоть до оси, поэтому` +
        equation`$h(r)=H-d+2d\,(r/a)^2.$` +
        paragraph`При $d>H$ центр дна обнажается. Из условия сохранения объема $2\int_0^a h(r)r\,dr=a^2H$ находим радиус сухого круга и высоту воды за его границей.` +
        equation`$r_0=a\sqrt{1-\sqrt{H/d}},\quad h(r)=2d\,\dfrac{r^2-r_0^2}{a^2}\quad(r>r_0).$` +
        paragraph`В воде $p-p_a=\rho g(h(r)-z)$. В сухом круге на дно давит только воздух. Интеграл избыточного давления по дну равен весу всей воды. Полная сила с учетом атмосферы равна` +
        equation`$\mathcal P=\pi a^2(p_a+\rho gH).$` +
        paragraph`Для тела, неподвижного относительно воды, в законе Архимеда нужно учесть центробежное ускорение. У выталкивающей силы есть вертикальная составляющая вверх и, для тела в стороне от оси вращения, горизонтальная составляющая к оси. Здесь $V$ — вытесненный объем, $\vec r$ — радиус-вектор от оси.` +
        equation`$\vec F_A=-\int_V\rho\,(\vec g+\Omega^2\vec r)\,dV.$`,
      source: '№ 21.10 · т. 1, с. 178 · т. 2, с. 122'
    });
  };

  function rod({submerged, angle}) {
    const q = submerged / 100, theta = angle * Math.PI / 180;
    const material = rho * q * (2 - q);
    // Масштаб сил соответствует весу объема воды, равного объему всей палочки.
    const weight = material / rho, buoyancy = q, reaction = weight - buoyancy;
    const len = 330, dx = len * Math.cos(theta), dy = len * Math.sin(theta);
    const x = t => 55 + dx * t, y = t => 83 + dy * t;
    const level = y(1 - q), center = 1 - q / 2;
    const arm = t => dx * t / len;
    function force(t, value, name, color, align) {
      const dir = Math.sign(value), top = y(t) - 111 * value;
      return path(`M${x(t)} ${y(t)}V${top}m-6 ${dir * 10}l6 ${-dir * 10}l6 ${dir * 10}`, color, 3.6) +
        mark(x(t), y(t), 5.3, '#1b1024') + mark(x(t), y(t), 3.7, color) +
        caption(x(t) + align * 19, top + 7, name, color);
    }
    const dimension = (t, yy, name, color) =>
      path(`M55 ${yy}H${x(t)}m0 -5v10M55 ${yy-5}v10`, color, 2) +
      caption(x(t) + 13, yy + 7, 'b<tspan dy="4" font-size="15">' + name + '</tspan>', color, 'start');
    return {
      view: frame('fl-rod', 'Палочка погружена на ' + submerged + ' процентов. Сила Архимеда приложена дальше от шарнира, чем сила тяжести.', `
        <rect x="20" y="${level}" width="400" height="${358-level}" fill="url(#fl-rod-water)"/>
        ${path(`M20 ${level}H420`, cyan, 7, 'opacity=".2"')}
        ${path(`M20 ${level}H420`, cyan, 2)}
        ${path('M20 355V83H55', ink, 3)}
        ${path('M55 83H201', ink, 1.4, 'stroke-dasharray="4 6" opacity=".63"')}
        ${path(`M116 83A61 61 0 0 1 ${x(61/len)} ${y(61/len)}`, gold, 2.5)}
        ${caption(131, 70, angle + '°', gold)}
        ${path(`M55 83V340M${x(.5)} ${y(.5)}V301M${x(center)} ${y(center)}V337`, ink, 1.35, 'opacity=".59" stroke-dasharray="5 6"')}
        ${dimension(.5, 301, 'P', pink)}
        ${dimension(center, 337, 'A', cyan)}
        ${path(`M55 83L${x(1)} ${y(1)}`, '#130d22', 18)}
        ${path(`M55 83L${x(1)} ${y(1)}`, '#f8dfb9', 11)}
        ${path(`M${x(1-q)} ${level}L${x(1)} ${y(1)}`, '#59cbc9', 11)}
        ${mark(55, 83, 11, gold)}${mark(55, 83, 9, '#130d22')}${caption(36, 72, 'O')}
        ${force(0, reaction, 'R', gold, 1)}
        ${force(.5, -weight, 'P', pink, -1)}
        ${force(center, buoyancy, 'A', cyan, 1)}
      `),
      legend: '<i>P</i> — вес палочки, <b>A</b> — сила Архимеда, <span>R</span> — реакция шарнира. Горизонтальные отрезки внизу показывают плечи сил.',
      rows: [
        ['Плечо веса', fmt(arm(.5), 3) + ' L'],
        ['Плечо силы Архимеда', fmt(arm(center), 3) + ' L'],
        ['Плотность', fmt(material, 1) + ' кг/м³'],
        ['Реакция R / P', fmt(reaction / weight, 3)]
      ],
      note: 'Плечо силы Архимеда в ' + fmt(weight / buoyancy, 2) + ' раза длиннее плеча веса. Поэтому для равновесия достаточно меньшей силы. Измените угол, сохранив долю в воде. Оба плеча изменятся в одной пропорции, а плотность останется той же.'
    };
  }
  window.FluidLabB = function(root) {
    experiment(root, {
      intro: paragraph`Тонкая однородная палочка длины $L$ закреплена на шарнире $O$ над водой. В равновесии половина палочки находится под водой. Какова плотность материала и какую долю веса принимает на себя шарнир? Меняйте угол и долю погружения. Для каждого положения показана плотность, при которой палочка останется в равновесии.`,
      controls: [
        ['submerged', 'Доля в воде', 25, 75, 1, 50, '%', 0],
        ['angle', 'Угол к горизонту', 18, 39, 1, 28, '°', 0]
      ],
      actions: [['На четверть', {submerged: 25}], ['Наполовину', {submerged: 50}], ['На три четверти', {submerged: 75}]],
      draw: rod,
      solution:
        paragraph`Пусть $q$ — доля длины в воде, $V$ — объем всей палочки, $\rho$ — плотность воды. Вес $P=\rho_{\text{п}}gV$ приложен в середине палочки. Сила Архимеда $A=q\rho gV$ приложена в середине мокрой части.` +
        paragraph`Плечо вертикальной силы — горизонтальное расстояние от шарнира до линии ее действия. При наклоне $\alpha$ к горизонту получаем` +
        equation`$b_P=\dfrac L2\cos\alpha,\qquad b_A=L\left(1-\dfrac q2\right)\cos\alpha.$` +
        paragraph`Реакция проходит через шарнир, поэтому ее момент равен нулю. Из равенства моментов $Pb_P=Ab_A$ сокращаем общий множитель $L\cos\alpha$. Из равновесия сил по вертикали находим $R=P-A$.` +
        equation`$\rho_{\text{п}}=\rho q(2-q),\qquad \dfrac RP=\dfrac{1-q}{2-q}.$` +
        paragraph`Когда $q=1/2$, плечо силы Архимеда в полтора раза длиннее плеча веса. Значит, вода поддерживает две трети веса, шарнир — одну треть.` +
        equation`$\rho_{\text{п}}=\dfrac34\rho=750\,\text{кг/м}^3,\qquad \dfrac RP=\dfrac13.$`,
      source: '№ 21.8 · т. 1, с. 177 · т. 2, с. 121'
    });
  };
})();
