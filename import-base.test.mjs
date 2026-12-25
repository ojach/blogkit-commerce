import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchCatalog, normalizeProduct } from './import-base.mjs';

const shop = {shop_id:'sample', shop_name:'革製品店', shop_url:'https://example.base.shop/', able_to_business:true, using_only_cart:false, mail_address:'private@example.com'};
const item = {type:'normal',id:106048551,name:'薄型ウォレット',detail:'本革を使用。',visible:true,price:4480,stock:1,sales_status:'item_now_on_sale',images:[{url:'https://example.com/photo.png',square_url:'https://example.com/square.png'}],categories:[],modified_at:'2025-04-30T11:35:34Z',_links:{private:'not exported'}};

test('normalization and privacy', () => {
  const p = normalizeProduct(item, shop);
  assert.equal(p.title,'薄型ウォレット');
  assert.equal(p.price,4480);
  assert.equal(p.shop_url,'https://example.base.shop/items/106048551');
  assert.equal(p.status,'available');
  assert.equal(normalizeProduct({...item, stock:0},shop).status,'sold_out');
  assert.equal(normalizeProduct({...item, visible:false},shop),null);
  assert.equal(normalizeProduct({...item, type:'digital'},shop),null);
  assert.equal(p._links,undefined);
});
test('fetches 2 pages and filters account data', async () => {
  const calls = [];
  const catalog = await fetchCatalog('dummy', async url => {
    calls.push(url);
    const data = url.endsWith('/api/user') ? shop
      : url.endsWith('offset=0') ? Array.from({length:100},(_,i)=>({...item,id:i+1}))
      : [{...item,id:101},{...item,id:102,type:'digital'}];
    return new Response(JSON.stringify(data), {headers:{'Content-Type':'application/json'}});
  });
  assert.equal(catalog.products.length,101);
  assert.equal(catalog.skipped,1);
  assert.equal(calls.length,3);
  assert.equal(catalog.shop.title,'革製品店');
  assert.ok(!JSON.stringify(catalog).includes('private@example.com'));
});
test('API errors stop import', async () => {
  await assert.rejects(fetchCatalog('dummy', async()=>new Response('',{status:401})), /401/);
});
