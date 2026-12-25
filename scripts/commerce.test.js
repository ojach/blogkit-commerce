import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogFrom, productCard, productEmbed } from './commerce.js';
const item = {id:'one',permalink:'one',title:'<script>alert(1)</script>',description:'" hi',images:[],status:'display_only',price:null};
test('output escapes data and allows display-only products',()=>{
  const catalog = catalogFrom({products:[item]});
  const card = productCard(catalog.products[0],x=>'/demo'+x);
  assert.ok(card.includes('/demo/products/one/'));
  assert.ok(card.includes('&lt;script&gt;'));
  assert.ok(!card.includes('<script>'));
  assert.ok(productEmbed(catalog.products[0],x=>x).includes('展示品'));
});
test('rejects path traversal, duplicated routes and unsafe links',()=>{
  assert.throws(()=>catalogFrom({products:[{...item,permalink:'../bad'}]}));
  assert.throws(()=>catalogFrom({products:[item,{...item,id:'two'}]}));
  assert.throws(()=>catalogFrom({products:[{...item,shop_url:'javascript:alert(1)'}]}));
});
