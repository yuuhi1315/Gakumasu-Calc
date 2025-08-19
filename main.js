"use strict";

// 要素取得ショートカット
const $ = (id) => document.getElementById(id);

// 入力値の正規化（カンマ除去など）
function normalizeNumericInput(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim().replace(/,/g, "");
}

// 数値化（失敗時は def）
function toNumber(value, def = 0) {
  const v = normalizeNumericInput(value);
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

// 丸め関数
function roundBy(mode, x) {
  switch (mode) {
    case "floor": return Math.floor(x);
    case "ceil":  return Math.ceil(x);
    case "none":  return x;
    default:      return Math.round(x); // round
  }
}

// 例：レベル係数（必要に応じて実ゲーム式に差し替え）
function levelCoef(level) {
  const lv = Math.max(1, toNumber(level, 1));
  if (lv <= 50) return 1.00;
  if (lv >= 200) return 1.20;
  // Lv50で1.00 → Lv200で1.20へ線形
  return 1.00 + (lv - 50) * (0.20 / 150);
}

// 3桁区切り
function fmt(n) {
  return Number.isFinite(n) ? new Intl.NumberFormat().format(n) : "—";
}

// 入力の妥当性チェック（最小/最大）
function validateInput(inputEl) {
  const min = inputEl.min !== "" ? Number(inputEl.min) : -Infinity;
  const max = inputEl.max !== "" ? Number(inputEl.max) : +Infinity;
  const val = toNumber(inputEl.value, NaN);
  const isInvalid = !Number.isFinite(val) || val < min || val > max;
  inputEl.classList.toggle("invalid", isInvalid);
}

// 計算本体
function compute() {
  // 入力読み取り
  const level = toNumber($("level").value, 1);
  const atk   = toNumber($("atk").value, 0);
  const mult  = toNumber($("mult").value, 0) / 100;
  const buff  = toNumber($("buff").value, 0) / 100;
  const mode  = $("round").value;

  // 妥当性チェック
  ["level","atk","mult","buff"].forEach((id) => validateInput($(id)));

  // 計算
  const coef  = levelCoef(level);
  const raw   = atk * (1 + buff) * mult * coef;
  const dmg   = roundBy(mode, raw);

  // 画面反映
  $("damage").textContent = fmt(dmg);
  $("breakdown").textContent =
    `基礎${fmt(atk)} × (1 + ${(buff*100).toFixed(1)}%) × ${(mult*100).toFixed(1)}% × Lv係数${coef.toFixed(3)} = ${raw.toFixed(2)} → ${mode}`;

  // 状態をURLとローカルに保存（共有＆復元）
  const params = new URLSearchParams({
    level, atk, mult: $("mult").value, buff: $("buff").value, round: mode
  });
  history.replaceState(null, "", `${location.pathname}?${params.toString()}`);
  localStorage.setItem("calc_state", params.toString());
}

// URLクエリとlocalStorageから復元
function restoreState() {
  const apply = (qs) => {
    for (const id of ["level","atk","mult","buff","round"]) {
      if (qs.has(id)) $(id).value = qs.get(id);
    }
  };
  const fromUrl = new URLSearchParams(location.search);
  if (fromUrl.toString()) apply(fromUrl);
  else {
    const saved = localStorage.getItem("calc_state");
    if (saved) apply(new URLSearchParams(saved));
  }
}

// 共有リンクをクリップボードへ
async function copyShareLink() {
  try {
    await navigator.clipboard.writeText(location.href);
    alert("現在の設定で共有リンクをコピーしました！");
  } catch {
    // 失敗時は手動コピーのダイアログ
    prompt("コピーできない場合は、下のリンクを手動でコピーしてください。", location.href);
  }
}

// リセット
function resetInputs() {
  $("level").value = 50;
  $("atk").value   = 1200;
  $("mult").value  = 180;
  $("buff").value  = 25;
  $("round").value = "round";
  compute();
}

// 初期化
function init() {
  restoreState();
  // 入力イベント
  ["level","atk","mult","buff","round"].forEach((id) => {
    $(id).addEventListener("input", compute);
    $(id).addEventListener("blur", (e) => validateInput(e.target));
  });
  // ボタン
  $("share").addEventListener("click", copyShareLink);
  $("reset").addEventListener("click", resetInputs);

  compute();
}

document.addEventListener("DOMContentLoaded", init);
