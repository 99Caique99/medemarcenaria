// De onde a visita veio, pela URL (utm_* e IDs de clique do Google Ads).
// Usado na mensagem do WhatsApp. A abertura usa o mesmo teste, repetido no <script> inline
// do <head> de index.html (precisa rodar antes do primeiro paint) — se mudar aqui, mude lá.
const REDES = {
  google: 'Google',
  instagram: 'Instagram', ig: 'Instagram',
  facebook: 'Facebook', fb: 'Facebook',
};
const MEIOS_PAGOS = ['cpc', 'paid', 'pago'];
const CLIQUE_GOOGLE = ['gclid', 'gbraid', 'wbraid'];

export function origem(search = window.location.search) {
  const p = new URLSearchParams(search);
  const fonte = (p.get('utm_source') || '').toLowerCase();
  const meio = (p.get('utm_medium') || '').toLowerCase();
  const cliqueGoogle = CLIQUE_GOOGLE.some((k) => p.has(k));
  const rede = REDES[fonte] || (cliqueGoogle ? 'Google' : null);
  const anuncio = MEIOS_PAGOS.includes(meio) || cliqueGoogle;
  return { rede, anuncio };
}

export function textoWhatsApp(search) {
  const { rede, anuncio } = origem(search);
  if (rede && anuncio) return `Olá! Vi o anúncio de vocês no ${rede} e quero fazer um orçamento.`;
  if (rede) return `Olá! Vim pelo ${rede} e quero fazer um orçamento.`;
  return 'Olá! Vim pelo site e quero fazer um orçamento.';
}

// Os botões continuam sendo <a href="https://wa.me/..."> (o Tag Manager conta o clique pelo link);
// aqui só troca o ?text= de cada um, mantendo o número que já está no HTML.
export function initWhatsAppLinks() {
  const texto = encodeURIComponent(textoWhatsApp());
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach((a) => {
    const numero = a.getAttribute('href').slice('https://wa.me/'.length).split('?')[0];
    a.setAttribute('href', `https://wa.me/${numero}?text=${texto}`);
  });
}
