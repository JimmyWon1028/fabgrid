# fabui.Calendar API

`fabui.Calendar` 是 FabUI core 內建的 pure JavaScript 月曆元件。API 與 Default 視覺參考 jQuery EasyUI Calendar，但不依賴 jQuery 或 EasyUI runtime。它和 Date EditBox、FabGrid 日期 editor 共用同一個 `DatePopup` 日曆 renderer、月份選單、日期驗證、農民曆與 17 組 theme 樣式。

## 建立 Calendar

```html
<div id="calendar"></div>

<script>
  var calendar = new fabui.Calendar('#calendar', {
    locale: 'zh-TW',
    onSelect: function(date) {
      console.log(date);
    }
  });
</script>
```

預設尺寸為 `180 × 180`，一週從星期日開始，週次與農民曆均不顯示。`showLunar` 必須明確設為 `true` 才會在國曆日期下方顯示農曆。

## Options

| Option | 預設值 | 說明 |
| --- | --- | --- |
| `width` / `height` | `180` / `180` | 數字使用 px，也可傳 CSS 尺寸字串。 |
| `fit` | `false` | 設為 `true` 時填滿父容器。 |
| `border` | `true` | 是否顯示外框。 |
| `showWeek` | `false` | 是否顯示週次欄。 |
| `weekNumberHeader` | `''` | 週次欄標題。 |
| `getWeekNumber(date)` | ISO week | 自訂週次計算。 |
| `firstDay` | `0` | 每週第一天，`0` 到 `6` 代表星期日至星期六。 |
| `showPreviousWeek` | `false` | 設為 `true` 時，若當月 1 日剛好是 `firstDay`，第一列顯示前一週，與 EasyUI 的 42 格排列一致。 |
| `weeks` | locale pack | 七個星期標題。 |
| `months` | locale pack | 十二個月份名稱。 |
| `year` / `month` | 目前年月 | 初始顯示年月；`month` 為 `1` 到 `12`。 |
| `current` | 今天 | 目前選取日期。 |
| `formatter(date)` | 日期數字 | 自訂日期格顯示文字。 |
| `styler(date)` | `''` | 回傳 CSS 字串，或 `{ class, style }`。 |
| `validator(date)` | 永遠有效 | 回傳 `false` 會停用該日期。 |
| `showLunar` | `false` | 顯示農民曆日期。 |
| `holidays` | `null` | 傳入 `[{ dt: 'YYYYMMDD', rem: '文字' }]` 啟用假日標示與換行。空陣列清空標示，`null` 還原原有排版。 |
| `locale` | `'en'` | `en`、`zh-TW` 或 `zh-CN`。 |
| `theme` | `'inherit'` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `cls` | `''` | 加到 Calendar 內層 panel 的自訂 class。 |
| `ariaLabel` | `null` | 覆寫 Calendar 的 accessible name。 |
| `yearText` | locale pack | 年份選單按鈕的 accessible name。 |
| `previousYearText`／`nextYearText` | locale pack | 上一年／下一年按鈕文字。 |
| `previousMonthText`／`nextMonthText` | locale pack | 上一月／下一月按鈕文字。 |
| `onSelect(date)` | `null` | 使用者或 `select()` 選取日期後觸發。 |
| `onChange(newDate, oldDate)` | `null` | 選取日期實際變更後觸發。 |
| `onNavigate(year, month)` | `null` | 使用假日陣列時，初次顯示及切換年月各觸發一次。同月更新或重繪不重複觸發。未啟用時沿用原有的重繪通知。 |
| `onResize(calendar, args)` | `null` | `resize()` 完成後觸發。 |

`formatter` 的回傳值以文字輸出，不會執行 HTML。`styler` 的 class 套在日期格 `td`，style 可使用 CSS 字串或 style object。

## Properties

| Property | 說明 |
| --- | --- |
| `hostElement` | 建立 Calendar 的 host element。 |
| `calendarElement` | 共用 DatePopup 建立的 `.fui-calendar` element。 |
| `options` | 目前完整 options。 |
| `theme` | 正規化後的 theme 名稱。 |

## Methods

| Method | 說明 |
| --- | --- |
| `calendar()` | 取得 `.fui-calendar` element。 |
| `resize({ width, height })` | 動態調整尺寸；省略參數時依目前 options 重算。 |
| `moveTo(date)` | 有效日期通過 `validator` 後，收合年月選單並顯示選取日期，即使日期相同也會收合。日期變更時觸發 `change`。傳入 `null` 會清除選取並移到今天。 |
| `select(date)` | 選取有效日期，觸發 `select`，實際變更時再觸發 `change`。 |
| `refresh()` | 依目前 options 重新繪製。 |
| `setOptions(options)` | 更新 options 並重繪。 |
| `setTheme(theme)` | 更新相容 theme 狀態，不載入或切換 CSS。 |
| `setLocale(locale, messages?)` | 切換三語系，可覆寫語系文字。 |
| `on(name, listener)` / `off(name, listener?)` | 訂閱或解除 `select`、`change`、`navigate`、`resize`。 |
| `destroy()` / `dispose()` | 移除事件與 DOM，還原原始 host。 |

所有 setter 與操作 methods 都回傳 Calendar instance。Calendar 建立後也可用 `fabui.Control.getControl(host)` 或 `fabui.Calendar.getControl(host)` 取得 instance。

## 中文農民曆與假日文字

```js
var lunarCalendar = new fabui.Calendar('#lunarCalendar', {
  width: 483,
  height: 560,
  current: new Date(2026, 11, 17),
  locale: 'zh-TW',
  showLunar: true,
  showPreviousWeek: true,
  holidays: [
    { dt: '20261220', rem: '星期日' },
    { dt: '20261225', rem: '行憲紀念日' },
    { dt: '20261226', rem: '星期六' }
  ]
});

lunarCalendar.setOptions({ showLunar: false });
lunarCalendar.setOptions({ showLunar: true });
```

啟用 `showLunar` 後，Calendar、EditBox 日期面板、Grid 日期編輯器和搜尋列都依日期格的國曆年月日查詢內建農民曆。相同年月日使用相同的農曆月界，不依賴瀏覽器的 ICU 版本、網路服務或外部資料。傳入 JavaScript `Date` 時仍取當地年月日，同一時間點在不同時區可能代表不同國曆日期。

支援西元 1–9999 年。1901–2100 年已逐日核對[香港天文台公曆與農曆對照表](https://www.hko.gov.hk/tc/gts/time/conversion1_text.htm)。其餘年份為固定推算值，尤其遠古與遠期日期，不能視為歷代實際曆法或未來官方公布結果。獨立 Calendar 的 `year` 可直接傳入 1–99。自行建立這些年份的 `Date` 時，請用 `setFullYear(year, monthIndex, day)`，避免 JavaScript 建構式自動加上 1900。

內建資料依 Jean Meeus《Astronomical Algorithms》第 25、49 章的太陽黃經與朔時公式及 [NASA ΔT 近似式](https://eclipse.gsfc.nasa.gov/SEhelp/deltatpoly2004.html) 離線推算，遠期沿用外推值。以東八區劃分日期，1914–1928 年朔日採[北京地方平時](https://ytliu0.github.io/ChineseCalendar/computation_chinese.html)。冬至所在月為十一月，兩個冬至月之間有十三個月時，取第一個不含中氣的月為閏月。執行時從春節相對元旦的日數、閏月及各月長度定位農曆日期。

每月初一會顯示月份，例如「冬月 初一」、「閏六月 初一」。關閉農民曆仍保留假日文字。切換顯示及更新資料都保留目前年月和已選日期。

傳入陣列後，Calendar 依本地國曆日期比對畫面上的 42 格，包含相鄰月份。同日取最後一筆。只有符合的日期以橘紅色顯示，空白備註仍會標色。週末沒有資料就視為一般日期。備註以純文字換行，內容超過容器高度時可在日期區捲動。這兩個新選項僅適用於獨立 Calendar。

## 切換月份後更新資料

建立時傳入 `holidays: []`。下例中的 `fetchRows` 由應用程式提供，回傳含日期陣列的 Promise。跨月快速切換時僅套用最後一次請求的結果。

```js
function createCalendar(host, fetchRows) {
  var request = 0;
  return new fabui.Calendar(host, {
    fit: true,
    locale: 'zh-TW',
    showLunar: true,
    showPreviousWeek: true,
    holidays: [],
    onNavigate: async function(year, month) {
      var id = ++request;
      var calendar = fabui.Calendar.getControl(this);
      var rows = await fetchRows(year, month);
      if (id === request && fabui.Calendar.getControl(this) === calendar) {
        calendar.setOptions({ holidays: rows });
      }
    }
  });
}
```

`setOptions({ holidays: rows })` 會取代整份資料並重繪，無須再呼叫 `refresh()`。若需標示相鄰月份的假日，傳入的資料也要包含那些日期。
