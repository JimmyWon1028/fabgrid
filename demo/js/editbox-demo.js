(function(global) {
  'use strict';

  function text(value) {
    return value == null || value === '' ? '—' : String(value);
  }

  function mountEditBoxDemo(fabui) {
    var boxes = {};
    var output = document.getElementById('editbox-output');
    var themeSelect = document.getElementById('calendar-theme');
    var render;

    if (!fabui || typeof fabui.EditBox !== 'function') {
      throw new Error('fabui.EditBox class is unavailable.');
    }

    if (global.fabuiDemoTheme && global.fabuiDemoTheme.current) {
      themeSelect.value = global.fabuiDemoTheme.current;
    }

    boxes.focusOrigin = new fabui.EditBox('#edit-focus-origin', { width: 280 });
    boxes.focusCombo = new fabui.EditBox('#edit-focus-combo', {
      editor: 'combo',
      width: 280,
      editable: false,
      focusable: false,
      selectOnNavigation: true,
      data: [
        { value: '1', text: '進銷存' },
        { value: '2', text: '會計' }
      ]
    });
    boxes.mask = new fabui.EditBox('#edit-mask', { width: 280, clearButton: true, prompt: '輸入數字後切換遮罩' });
    boxes.mask.setMask('9999/99/99', true);
    boxes.letterCase = new fabui.EditBox('#edit-case', { width: 280, clearButton: true });
    var maskError = document.getElementById('mask-error');
    boxes.mask.on('change', function() { maskError.textContent = ''; });
    document.querySelectorAll('[data-mask]').forEach(function(button) {
      button.addEventListener('click', function() {
        try {
          boxes.mask.setMask(button.dataset.mask || null);
          maskError.textContent = '';
          render();
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          maskError.textContent = '目前內容不符合新遮罩，請先修改或清除。';
        }
      });
    });
    document.querySelectorAll('[data-case]').forEach(function(button) {
      button.addEventListener('click', function() {
        boxes.letterCase.setCharCase(button.dataset.case);
        render();
      });
    });

    boxes.name = new fabui.EditBox('#edit-name', {
      editor: 'text',
      width: 280,
      prompt: '請輸入姓名',
      icons: [{
        iconCls: 'icon-refwin',
        title: '選擇參照',
        ariaLabel: '選擇參照',
        width: 28,
        onClick: function() {
          this.setValue('參照-001');
        }
      }],
      clearButton: true
    });
    if (document.getElementById('edit-two-buttons')) {
      boxes.twoButtons = new fabui.EditBox('#edit-two-buttons', {
        editor: 'text',
        width: 280,
        icons: [{
          iconCls: 'icon-search',
          title: '搜尋',
          ariaLabel: '搜尋',
          width: 28,
          onClick: function() {
            this.setValue('搜尋結果');
          }
        }, {
          iconCls: 'icon-clear',
          title: '清除',
          ariaLabel: '清除',
          width: 28,
          onClick: function() {
            this.clear();
          }
        }]
      });
      boxes.leftButton = new fabui.EditBox('#edit-left-button', {
        editor: 'text',
        width: 280,
        icons: [{
          iconCls: 'icon-refwin',
          title: '選擇左側參照',
          ariaLabel: '選擇左側參照',
          width: 28,
          align: 'left',
          onClick: function() {
            this.setValue('左側參照-001');
          }
        }]
      });
    }
    boxes.amount = new fabui.EditBox('#edit-amount', {
      editor: 'number',
      width: 280,
      min: 0,
      precision: 2,
      groupSeparator: ',',
      prefix: '$'
    });
    if (document.getElementById('edit-spinner-true')) {
      boxes.spinnerTrue = new fabui.EditBox('#edit-spinner-true', {
        editor: 'number',
        width: 280,
        spinner: true
      });
      boxes.spinnerRight = new fabui.EditBox('#edit-spinner-right', {
        editor: 'number',
        width: 280,
        spinner: 'right'
      });
      boxes.spinnerLeft = new fabui.EditBox('#edit-spinner-left', {
        editor: 'number',
        width: 280,
        spinner: 'left'
      });
    }
    boxes.date = new fabui.EditBox('#edit-date', {
      editor: 'date',
      width: 280,
      locale: 'zh-TW',
      mask: '9999/99/99',
      autoUnmask: true
    });
    boxes.datetime = new fabui.EditBox('#edit-datetime', {
      editor: 'datetime',
      width: 280,
      locale: 'zh-TW',
      showSeconds: true,
      clearButton: true
    });
    boxes.month = new fabui.EditBox('#edit-month', {
      editor: 'date',
      width: 280,
      locale: 'zh-TW',
      mask: '9999/99',
      autoUnmask: true
    });
    function monthSpinner(id, side) {
      return new fabui.EditBox(id, {
        editor: 'date',
        mask: '9999/99',
        spinner: side,
        autoUnmask: true,
        clearButton: true,
        width: 280,
        locale: 'zh-TW'
      });
    }
    boxes.monthSpin = monthSpinner('#edit-month-spin', true);
    boxes.monthLeft = monthSpinner('#edit-month-left', 'left');
    boxes.monthEmpty = monthSpinner('#edit-month-empty', 'right');
    boxes.monthReadonly = monthSpinner('#edit-month-readonly', true);
    boxes.monthDisabled = monthSpinner('#edit-month-disabled', true);
    var monthStatus = document.getElementById('month-status');
    boxes.monthSpin.textbox().addEventListener('input', function() { monthStatus.textContent = ''; });
    boxes.monthSpin.on('change', function() { monthStatus.textContent = ''; });
    document.getElementById('verify-month').addEventListener('click', function() {
      monthStatus.textContent = boxes.monthSpin.textbox().checkValidity() ?
        '有效年月 ' + boxes.monthSpin.getValue() : '請輸入四位年份及兩位月份（01 至 12）';
    });
    if (document.getElementById('edit-time')) {
      boxes.time = new fabui.EditBox('#edit-time', {
        editor: 'time',
        width: 280,
        locale: 'zh-TW'
      });
      boxes.timeSeconds = new fabui.EditBox('#edit-time-seconds', {
        editor: 'time',
        width: 280,
        locale: 'zh-TW',
        mask: '99:99:99',
        spinner: true
      });
    }
    boxes.status = new fabui.EditBox('#edit-status', {
      editor: 'combo',
      width: 280,
      locale: 'zh-TW',
      editable: true,
      limitToList: true,
      showValueInList: true,
      data: [
        { value: 'active', text: '啟用' },
        { value: 'paused', text: '暫停' },
        { value: 'closed', text: '結束' }
      ]
    });
    boxes.color = new fabui.EditBox('#edit-color', {
      editor: 'color',
      width: 280,
      locale: 'zh-TW'
    });

    render = function() {
      document.getElementById('focus-result').textContent =
        text(boxes.focusCombo.getText()) + ' (' + text(boxes.focusCombo.getValue()) + ')';
      var lines = [
        '元件主題：' + themeSelect.value,
        '遮罩：' + text(boxes.mask.options().mask) + '　顯示：' + text(boxes.mask.getText()) + '　資料：' + text(boxes.mask.getValue()),
        '大小寫：' + text(boxes.letterCase.options().charcase) + '　資料：' + text(boxes.letterCase.getValue()),
        '姓名：' + text(boxes.name.getValue()),
        '金額：' + text(boxes.amount.getValue())
      ];
      if (boxes.twoButtons) {
        lines.splice(
          2,
          0,
          '兩個自訂按鈕：' + text(boxes.twoButtons.getValue()),
          '左側自訂按鈕：' + text(boxes.leftButton.getValue())
        );
      }
      if (boxes.spinnerTrue) {
        lines.push(
          'Spinner true：' + text(boxes.spinnerTrue.getValue()),
          'Spinner right：' + text(boxes.spinnerRight.getValue()),
          'Spinner left：' + text(boxes.spinnerLeft.getValue())
        );
      }
      lines = lines.concat([
        '日期：' + text(boxes.date.getValue()),
        '日期時間：' + text(boxes.datetime.getValue()),
        '年月：' + text(boxes.month.getValue()),
        '右側微調：' + text(boxes.monthSpin.getText()) + '　資料：' + text(boxes.monthSpin.getValue()),
        '左側微調：' + text(boxes.monthLeft.getValue()),
        '空白年月：' + text(boxes.monthEmpty.getValue())
      ]);
      if (boxes.time) {
        lines.push(
          '時間：' + text(boxes.time.getValue()),
          '時間（含秒）：' + text(boxes.timeSeconds.getValue())
        );
      }
      lines = lines.concat([
        '狀態：' + text(boxes.status.getValue()),
        '顏色：' + text(boxes.color.getValue())
      ]);
      output.textContent = lines.join('\n');
    };

    Object.keys(boxes).forEach(function(name) {
      boxes[name].on('change', render);
    });

    document.getElementById('clear-all').addEventListener('click', function() {
      Object.keys(boxes).forEach(function(name) {
        boxes[name].clear();
      });
      render();
    });

    document.getElementById('reset-all').addEventListener('click', function() {
      Object.keys(boxes).forEach(function(name) {
        boxes[name].reset();
      });
      render();
    });

    themeSelect.addEventListener('change', function() {
      render();
    });

    render();
    global.editBoxDemo = boxes;
    return boxes;
  }

  global.mountFabUIEditBoxDemo = mountEditBoxDemo;
}(typeof window !== 'undefined' ? window : this));
