/** THE TABLE TABULAR DATA HANDS ON, one reading for the run and for every preview below it (fepi-1, 0.237). A preview
 *  read the stored file, so it did not see values edited by hand, a unit confirmed, or a date form declared, while the
 *  run did: the preview described a different table. The order is the run's: the file, converted where the step converts
 *  on each run; the edits; its wide reading; the confirmed units; the declared date forms. */
import {wideDataTable,declaredWide,declaredUnits,declaredDates,type DataTable,type TableFinding} from './data-table.js';
import {applyTableEdits,editsAt} from './cell-edits.js';
import type {WorkflowNode} from './types.js';

export function tableHandedOn(p:WorkflowNode<'table_input'>['params']):{table:DataTable;edited:ReturnType<typeof applyTableEdits>;findings:TableFinding[]}{
  const unedited=p.convertOnRun&&p.sourceTable&&p.wide
    ?wideDataTable(p.sourceTable,{...p.wide,valueField:p.valueField,primaryKey:p.data.primaryKey,secondaryKeys:p.data.secondaryKeys,...(p.unit?{unit:p.unit}:{})})
    :p.data;
  const edited=applyTableEdits(unedited,editsAt(p.edits??[]));
  const united=declaredUnits(declaredWide(edited.table,p.wide),p.columns);
  const dated=declaredDates(united.table,p.columns);
  return {table:dated.table,edited,findings:[...united.findings,...dated.findings]};
}
