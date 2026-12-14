import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Auditoría automatizada acotada: no equivale a certificación WCAG 2.2 AA.
for(const path of ['/','/recomendaciones','/admin/login']){
 test(`axe WCAG en ${path}`,async({page})=>{
   await page.goto(path);
   await expect(page.locator('main').first()).toBeVisible();
   const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
   expect(report.violations.map(item=>({id:item.id,impact:item.impact,elements:item.nodes.map(node=>node.target)}))).toEqual([]);
 });
}
