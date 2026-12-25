import fs from 'node:fs/promises';
import path from 'node:path';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const route = p => '/products/' + p.permalink + '/';
const safeSegment = v => typeof v === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(v);
const webUrl = v => {
  if (!v) return '';
  const u = new URL(v);
  if (u.protocol !== 'https:' || u.username || u.password) throw new Error('Only HTTPS remote URLs are accepted.');
  return u.href;
};
function imageUrl(value, href) {
  if (!value) return '';
  if (/^https:\/\//i.test(value)) return webUrl(value);
  if (/^\/images\/[a-zA-Z0-9._/-]+$/.test(value) && !value.split('/').includes('..')) return href(value);
  throw new Error('Invalid product image URL: ' + value);
}
export function catalogFrom(data) {
  if (!data || !Array.isArray(data.products)) throw new Error('products.json must have a products array.');
  const ids = new Set(), slugs = new Set();
  const products = data.products.map(p => {
    if (!safeSegment(p.id) || !safeSegment(p.permalink) || ids.has(p.id) || slugs.has(p.permalink))
      throw new Error('Invalid or duplicate product ID/permalink: ' + p.id);
    ids.add(p.id); slugs.add(p.permalink);
    if (typeof p.title !== 'string' || !p.title.trim() || !Array.isArray(p.images)) throw new Error('Invalid product: ' + p.id);
    if (p.price != null && (!Number.isFinite(p.price) || p.price < 0)) throw new Error('Invalid price: ' + p.id);
    for (const value of [...p.images, p.thumbnail].filter(Boolean)) imageUrl(value, x=>x);
    return {...p, description: String(p.description ?? ''), shop_url: webUrl(p.shop_url)};
  });
  return {products, shopUrl: webUrl(data.shop?.url), importDate: data.imported_at || ''};
}

const words = lang => lang === 'en' ? {
  products:'Products', blog:'Journal', shop:'Online shop', all:'View all products', view:'View in shop',
  price:'Check the latest price and availability at the shop.', noProducts:'No products yet.', search:'Search products',
  available:'Available', sold_out:'Sold out', coming_soon:'Coming soon', archived:'Archived', display_only:'Display only', unavailable:'Unavailable',
  back:'All products', gallery:'Product photos', noResults:'No matching products.', latest:'Latest articles', description:'Product details',
} : {
  products:'商品一覧', blog:'ブログ', shop:'オンラインショップ', all:'すべての商品を見る', view:'ショップで商品を見る',
  price:'最新の価格・在庫・購入条件はショップでご確認ください。', noProducts:'商品はまだありません。', search:'商品を検索',
  available:'販売中', sold_out:'売り切れ', coming_soon:'販売前', archived:'販売終了', display_only:'展示品', unavailable:'販売状況を確認',
  back:'商品一覧へ', gallery:'商品画像', noResults:'該当する商品はありません。', latest:'最新の記事', description:'商品詳細',
};
const price = (p, lang) => p.price == null ? '' : new Intl.NumberFormat(lang==='en'?'en-US':'ja-JP',{style:'currency',currency:p.currency || 'JPY'}).format(p.price);
const picture = (p,href,cls='') => {
  const url = imageUrl(p.thumbnail || p.images[0],href);
  return url ? '<img class="'+cls+'" src="'+esc(url)+'" alt="'+esc(p.title)+'" loading="lazy">' : '<div class="commerce-placeholder" aria-hidden="true"></div>';
};
const status = (p, lang) => words(lang)[p.status] || words(lang).unavailable;
export function productCard(p, href, lang='ja') {
  return '<a class="commerce-card" href="'+esc(href(route(p)))+'" data-product-card data-search-text="'+esc([p.title,p.description,...(p.categories||[])].join(' '))+'">'+picture(p,href)+'<div class="commerce-card-copy"><h3>'+esc(p.title)+'</h3><div class="commerce-card-meta"><span>'+esc(price(p,lang))+'</span><span class="commerce-state">'+esc(status(p,lang))+'</span></div></div></a>';
}
export function productEmbed(p,href,lang='ja') {
  if (!p) return '';
  return '<a class="commerce-embed" href="'+esc(href(route(p)))+'">'+picture(p,href)+'<span><strong>'+esc(p.title)+'</strong><span>'+esc(price(p,lang))+' · '+esc(status(p,lang))+'</span></span><span aria-hidden="true">→</span></a>';
}
export function landing({catalog,site,articles,href,lang}) {
  const w=words(lang);
  const hero=catalog.products.find(p=>p.images.length);
  const heroImage=site.commerce?.hero_image ? imageUrl(site.commerce.hero_image,href) : hero && imageUrl(hero.images[0],href);
  const headline=site.commerce?.headline || site.title;
  const description=site.commerce?.description || site.description || '';
  const cards=catalog.products.slice(0,4).map(p=>productCard(p,href,lang)).join('');
  const list=articles.slice(0,3).map(a=>'<li><a href="'+esc(href('/'+a.permalink+'/'))+'">'+esc(a.title)+'</a><p>'+esc(a.excerpt)+'</p></li>').join('');
  return '<main class="commerce-wrap"><section class="commerce-hero"><div class="commerce-hero-copy"><h1>'+esc(headline)+'</h1><p>'+esc(description)+'</p><div class="commerce-actions"><a class="commerce-button" href="'+esc(href('/products/'))+'">'+esc(w.products)+'</a>'+(catalog.shopUrl?'<a class="commerce-secondary" href="'+esc(catalog.shopUrl)+'">'+esc(w.shop)+' </a>':'')+'</div></div>'+(heroImage?'<img src="'+esc(heroImage)+'" alt="'+esc(hero?.title || site.title)+'" fetchpriority="high">':'')+'</section><section class="commerce-section"><div class="commerce-section-head"><h2>'+esc(w.products)+'</h2><a href="'+esc(href('/products/'))+'">'+esc(w.all)+' →</a></div><div class="commerce-grid">'+(cards||'<p>'+esc(w.noProducts)+'</p>')+'</div><p class="muted">'+esc(w.price)+'</p></section><section class="commerce-section"><div class="commerce-section-head"><h2>'+esc(w.latest)+'</h2><a href="'+esc(href('/blog/'))+'">'+esc(w.blog)+' →</a></div><ul class="commerce-journal">'+list+'</ul></section></main>';
}
export async function buildCommerce({catalog,out,href,absoluteUrl,render,lang}) {
  const w=words(lang), links=[];
  async function write(url,title,description,body,ogImage='') {
    const dest=path.join(out,url.slice(1),'index.html');
    await fs.mkdir(path.dirname(dest),{recursive:true});
    await fs.writeFile(dest,render({title,description,canonical:absoluteUrl(url),body,ogImage}));
    links.push('<url><loc>'+esc(absoluteUrl(url))+'</loc></url>');
  }
  const cards=catalog.products.map(p=>productCard(p,href,lang)).join('');
  await write('/products/',w.products,w.products,'<main class="commerce-wrap"><header class="commerce-list-head"><h1>'+esc(w.products)+'</h1><label for="product-search">'+esc(w.search)+'</label><input id="product-search" class="search" type="search" placeholder="'+esc(w.search)+'" data-product-search><p class="muted">'+esc(w.price)+'</p></header><div class="commerce-grid">'+(cards||'<p>'+esc(w.noProducts)+'</p>')+'</div><p data-product-empty hidden>'+esc(w.noResults)+'</p></main><script src="'+esc(href('/js/products.js'))+'" defer></script>');
  for (const p of catalog.products) {
    const imageLinks=p.images.map((img,i)=>'<a href="'+esc(imageUrl(img,href))+'" target="_blank" rel="noopener"><img src="'+esc(imageUrl(img,href))+'" alt="'+esc(p.title+' '+(i+1))+'" '+(i===0?'fetchpriority="high"':'loading="lazy"')+'></a>');
    const images=(imageLinks[0] || '')+(imageLinks.length>1?'<div class="commerce-thumbnails">'+imageLinks.slice(1).join('')+'</div>':'');
    const button=p.shop_url?'<a class="commerce-button" href="'+esc(p.shop_url)+'">'+esc(w.view)+' </a>':'';
    const body='<main class="commerce-wrap"><a class="commerce-back" href="'+esc(href('/products/'))+'">← '+esc(w.back)+'</a><div class="commerce-detail"><section class="commerce-gallery" aria-label="'+esc(w.gallery)+'">'+images+'</section><section class="commerce-detail-copy"><h1>'+esc(p.title)+'</h1><p class="commerce-detail-price">'+esc(price(p,lang))+'</p><p class="commerce-state">'+esc(status(p,lang))+'</p>'+button+(p.shop_url?'<p class="muted">'+esc(w.price)+'</p>':'')+'<h2>'+esc(w.description)+'</h2><div class="commerce-description">'+esc(p.description)+'</div></section></div></main>';
    const thumb=imageUrl(p.thumbnail||p.images[0],href);
    await write(route(p),p.title,p.description.replace(/\s+/g,' ').trim().slice(0,160)||p.title,body,thumb?new URL(thumb,absoluteUrl('/')).href:'');
  }
  return links;
}
