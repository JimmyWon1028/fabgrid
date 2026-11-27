import { createEditorDefinitions } from './editbox-definitions.js?v=20260803-text-charcase-v2';
import { createColorEditBoxFactory } from './color-editbox.js?v=20260729-color-palette-layout-v2';
import { createTextBoxFactory } from './text-editbox.js?v=20260803-text-charcase-v2';
import { createNumberBoxFactory } from './number-editbox.js?v=20260803-text-charcase-v2';
import { createTimeBoxFactory } from './time-editbox.js?v=20260927-priority-audit-fixes-v1';
import { createDateBoxFactory } from './date-editbox.js?v=20260803-text-charcase-v2';
import { createComboBoxFactory } from './combo-editbox.js?v=20261030-combogrid-v1';
import { createEditBoxBaseFactory } from './editbox-base.js?v=20261030-combogrid-v1';
import { createComboGridFactory } from './combogrid-editbox.js?v=20261030-combogrid-v1';
import { createFabGridFactory } from '../grid/fabgrid.js?v=20261022-search-row-clear-v3';

export function createEditBoxFactory(editorDefinitions, FabGrid) {
  var definitions = editorDefinitions || createEditorDefinitions();
  var TextBox = createTextBoxFactory(definitions);
  var NumberBox = createNumberBoxFactory(TextBox, definitions);
  var TimeBox = createTimeBoxFactory(TextBox, definitions);
  var DateBox = createDateBoxFactory(TextBox, definitions);
  var ComboBox = createComboBoxFactory(TextBox, definitions);
  var ColorEditBox = createColorEditBoxFactory(TextBox, definitions);
  var factories = {
    text: TextBox,
    number: NumberBox,
    time: TimeBox,
    date: DateBox,
    combo: ComboBox,
    color: ColorEditBox,
    combogrid: createComboGridFactory(TextBox, definitions, FabGrid || createFabGridFactory(definitions))
  };
  return createEditBoxBaseFactory(definitions, factories);
}

export var editorDefinitions = createEditorDefinitions();
export var EditBox = createEditBoxFactory(editorDefinitions);
export default EditBox;
