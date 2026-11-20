import { sopCollectFieldsSchema } from '@powerxi/contracts/schemas/sop';
import { node } from '../ui';
export function collectForm(value: unknown) {
  const fields=sopCollectFieldsSchema.parse(value), form=node('form');
  const controls = new Map<string, HTMLInputElement|HTMLSelectElement>();
  for (const field of fields) {
    const label=node('label',field.label+(field.required?' *':''));
    const input=field.inputType==='boolean' ? node('select') : node('input');
    if(input instanceof HTMLSelectElement) for(const [value,text] of [['','请选择'],['true','是'],['false','否']]){const option=node('option',text);option.value=value;input.append(option);}
    else {input.type=field.inputType==='text'?'text':field.inputType; if(field.inputType==='number')input.step='any';}
    input.name=field.key;input.required=field.required;controls.set(field.key,input);label.append(input);
    if(field.description)label.append(node('small',field.description));form.append(label);
  }
  return {form,values(){
    if(!form.reportValidity())throw new Error('请补齐当前表单。');
    const values:Record<string,string|number|boolean>={};
    for(const field of fields){const raw=controls.get(field.key)!.value;if(raw==='')continue;
      values[field.key]=field.inputType==='boolean'?raw==='true':field.inputType==='number'?Number(raw):raw;
      if(typeof values[field.key]==='number'&&!Number.isFinite(values[field.key]))throw new Error('请输入有效数字。');
    }return values;
  }};
}
