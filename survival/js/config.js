// 全国ランキングの接続先（Google Apps Script のウェブアプリURL）。スプレッドシートに登録される。
// claude.ai のページの中からは外部に接続できないため、そこでは端末の中だけのランキングになる。
window.RANK_URL=/claude|anthropic/i.test(location.hostname)?'':'https://script.google.com/macros/s/AKfycbwJJxKwpKkEki_wup5jkKjdM9vub1EMXjrzU47NtBe-pec_ja2_4OiTzkmwhrwBEmUGqQ/exec';
// 置き場所の決まりで接続を止められたときも、端末の中のランキングに切り替える。
addEventListener('securitypolicyviolation',e=>{if(/script\.google/.test(e.blockedURI))window.RANK_URL=''});
