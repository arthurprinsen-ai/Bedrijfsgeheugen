// Fill-in templates (RACI, PDCA, Ishikawa). Input stays in the visitor's browser.
// All visible wording comes from the page markup, so the English pages need no strings here.
(function () {
  'use strict';
  var SVG = 'http://www.w3.org/2000/svg';

  function download(name, type, content) {
    var url = URL.createObjectURL(new Blob([content], { type: type }));
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function csvCell(value) {
    var text = String(value);
    // Spreadsheet programs run cells that start with these characters as formulas.
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function wrap(text, size) {
    var lines = [];
    var line = '';
    String(text).split(/\s+/).forEach(function (word) {
      if (line && (line + ' ' + word).length > size) { lines.push(line); line = word; }
      else line = line ? line + ' ' + word : word;
    });
    if (line) lines.push(line);
    return lines;
  }

  function raci(box) {
    // A fresh copy drops the site-wide column sorting, which would reorder rows while typing.
    var original = box.querySelector('table');
    var table = original.cloneNode(true);
    table.querySelectorAll('th').forEach(function (th) {
      th.removeAttribute('data-sorteer');
      th.removeAttribute('tabindex');
    });
    original.replaceWith(table);
    var pristine = table.innerHTML;

    function fill(selector) {
      table.querySelectorAll(selector).forEach(function (input) { input.value = input.placeholder; });
    }
    var messages = {};
    box.querySelectorAll('[data-meld]').forEach(function (el) { messages[el.dataset.meld] = { el: el, text: el.textContent }; });

    function check() {
      var noA = [];
      var noR = [];
      table.querySelectorAll('tbody tr').forEach(function (row, index) {
        var values = Array.prototype.map.call(row.querySelectorAll('select'), function (s) { return s.value; });
        if (!values.join('') && !row.querySelector('[data-task]').value) return;
        if (values.filter(function (v) { return v.indexOf('A') > -1; }).length !== 1) noA.push(index + 1);
        if (!values.some(function (v) { return v.indexOf('R') > -1; })) noR.push(index + 1);
      });
      [['geen-a', noA], ['geen-r', noR]].forEach(function (pair) {
        var message = messages[pair[0]];
        message.el.hidden = !pair[1].length;
        message.el.textContent = message.text + ' ' + pair[1].join(', ') + '. ';
      });
      messages.goed.el.hidden = noA.length > 0 || noR.length > 0;
    }

    function clearCell(cell) {
      cell.querySelectorAll('input').forEach(function (i) { i.value = ''; i.removeAttribute('value'); });
      cell.querySelectorAll('select').forEach(function (s) { s.value = ''; });
    }

    function label(el, row, column) {
      var base = el.getAttribute('aria-label') || '';
      var numbers = [row, column];
      var i = 0;
      el.setAttribute('aria-label', base.replace(/\d+/g, function () { return numbers[i++] || numbers[0]; }));
    }

    var actions = {
      rij: function () {
        var rows = table.tBodies[0].rows;
        var clone = rows[rows.length - 1].cloneNode(true);
        var number = rows.length + 1;
        clearCell(clone);
        var task = clone.querySelector('[data-task]');
        label(task, number);
        task.placeholder = task.getAttribute('aria-label');
        clone.querySelectorAll('select').forEach(function (s, i) { label(s, number, i + 1); });
        table.tBodies[0].appendChild(clone);
      },
      kolom: function () {
        var head = table.tHead.rows[0];
        var number = head.cells.length;
        var th = head.cells[number - 1].cloneNode(true);
        clearCell(th);
        var role = th.querySelector('input');
        label(role, number);
        role.placeholder = role.getAttribute('aria-label');
        head.appendChild(th);
        Array.prototype.forEach.call(table.tBodies[0].rows, function (row, r) {
          var cell = row.cells[row.cells.length - 1].cloneNode(true);
          clearCell(cell);
          label(cell.querySelector('select'), r + 1, number);
          row.appendChild(cell);
        });
      },
      csv: function () {
        var lines = Array.prototype.map.call(table.rows, function (row) {
          return Array.prototype.map.call(row.cells, function (cell) {
            var field = cell.querySelector('input,select');
            return csvCell(field ? field.value : cell.textContent);
          }).join(';');
        });
        download('raci.csv', 'text/csv;charset=utf-8', '\ufeff' + lines.join('\r\n'));
      },
      leeg: function () {
        table.innerHTML = pristine;
        table.querySelectorAll('select').forEach(function (select) { select.value = ''; });
        fill('[data-role]');
      }
    };

    fill('[data-role],[data-task]');
    box.addEventListener('input', check);
    box.addEventListener('change', check);
    return { actions: actions, after: check };
  }

  function form(box) {
    var fields = box.querySelectorAll('[data-veld]');
    return {
      actions: {
        tekst: function () {
          var lines = Array.prototype.map.call(fields, function (f) {
            return f.closest('label').querySelector('span').textContent + '\r\n' + f.value + '\r\n';
          });
          download(box.dataset.sjabloon + '.txt', 'text/plain;charset=utf-8', '\ufeff' + lines.join('\r\n'));
        },
        leeg: function () { fields.forEach(function (f) { f.value = ''; }); }
      },
      after: function () {}
    };
  }

  function ishikawa(box) {
    var base = form(box);
    var chart = box.querySelector('svg');
    var head = box.querySelector('[data-veld="probleem"]');
    var categories = box.querySelectorAll('textarea[data-veld]');

    function node(name, attributes, text) {
      var el = document.createElementNS(SVG, name);
      Object.keys(attributes).forEach(function (key) { el.setAttribute(key, attributes[key]); });
      if (text) el.textContent = text;
      chart.appendChild(el);
      return el;
    }

    function draw() {
      chart.textContent = '';
      node('rect', { x: 0, y: 0, width: 960, height: 520, fill: '#FFFFFF' });
      node('line', { x1: 40, y1: 260, x2: 740, y2: 260, stroke: '#14171A', 'stroke-width': 3 });
      node('rect', { x: 740, y: 210, width: 200, height: 100, rx: 12, fill: '#2742D6' });
      wrap(head.value, 20).slice(0, 3).forEach(function (line, i) {
        node('text', { x: 840, y: 250 + i * 22, 'text-anchor': 'middle', fill: '#FFFFFF', 'font-size': 17, 'font-weight': 700 }, line);
      });
      categories.forEach(function (field, index) {
        var top = index % 2 === 0;
        var column = Math.floor(index / 2);
        var end = 270 + column * 220;
        var y = top ? 40 : 480;
        node('line', { x1: end - 90, y1: y, x2: end, y2: 260, stroke: '#14171A', 'stroke-width': 2 });
        node('text', { x: end - 90, y: top ? 28 : 504, 'text-anchor': 'middle', fill: '#2742D6', 'font-size': 18, 'font-weight': 700 },
          field.closest('label').querySelector('span').textContent);
        field.value.split('\n').map(function (v) { return v.trim(); }).filter(Boolean).slice(0, 5).forEach(function (cause, i) {
          var row = top ? 70 + i * 36 : 300 + i * 36;
          var x = end - 90 + 90 * ((top ? row - 40 : 480 - row) / 220);
          node('line', { x1: x - 150, y1: row + 4, x2: x, y2: row + 4, stroke: '#DCDFE6', 'stroke-width': 1 });
          node('text', { x: x - 6, y: row, 'text-anchor': 'end', fill: '#14171A', 'font-size': 13 },
            cause.length > 26 ? cause.slice(0, 25) + '…' : cause);
        });
      });
    }

    base.actions.svg = function () {
      var copy = chart.cloneNode(true);
      copy.setAttribute('xmlns', SVG);
      copy.setAttribute('font-family', 'Arial, sans-serif');
      download('ishikawa.svg', 'image/svg+xml;charset=utf-8', new XMLSerializer().serializeToString(copy));
    };
    box.addEventListener('input', draw);
    base.after = draw;
    return base;
  }

  var kinds = { raci: raci, pdca: form, ishikawa: ishikawa };
  document.querySelectorAll('[data-sjabloon]').forEach(function (box) {
    var make = kinds[box.dataset.sjabloon];
    // The build may emit this script twice; bind each template only once.
    if (!make || box.dataset.gekoppeld) return;
    box.dataset.gekoppeld = '1';
    var tool = make(box);
    box.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-actie]');
      if (!button) return;
      if (button.dataset.actie === 'print') { window.print(); return; }
      var action = tool.actions[button.dataset.actie];
      if (action) { action(); tool.after(); }
    });
    tool.after();
  });
})();
