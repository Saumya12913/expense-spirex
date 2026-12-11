const API_URL = "https://open.er-api.com/v6/latest/";

const form = document.getElementById("converter-form");
const amountInput = document.getElementById("amount");
const fromSelect = document.getElementById("from");
const toSelect = document.getElementById("to");
const swapBtn = document.getElementById("swap");
const convertBtn = document.getElementById("convert");
const resultBox = document.getElementById("result");
const resultFrom = document.getElementById("result-from");
const resultTo = document.getElementById("result-to");
const resultRate = document.getElementById("result-rate");
const errorBox = document.getElementById("error");
const updatedEl = document.getElementById("updated");

const rateCache = {}; // base currency -> API response

const currencyNames = (() => {
  try { return new Intl.DisplayNames(["en"], { type: "currency" }); }
  catch { return null; }
})();

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  resultBox.hidden = true;
}

function clearError() {
  errorBox.hidden = true;
}

async function fetchRates(base) {
  if (rateCache[base]) return rateCache[base];

  const response = await fetch(API_URL + encodeURIComponent(base));
  if (!response.ok) throw new Error("Network response was not ok");

  const data = await response.json();
  if (data.result !== "success") throw new Error("API returned an error");

  rateCache[base] = data;
  return data;
}

function formatMoney(value, code) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
      maximumFractionDigits: 4
    }).format(value);
  } catch {
    return `${value.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${code}`;
  }
}

function fillSelect(select, codes, selected) {
  select.innerHTML = "";
  codes.forEach(code => {
    const option = document.createElement("option");
    const name = currencyNames ? currencyNames.of(code) : "";
    option.value = code;
    option.textContent = name && name !== code ? `${code} - ${name}` : code;
    if (code === selected) option.selected = true;
    select.appendChild(option);
  });
}

async function convert() {
  clearError();

  const amount = parseFloat(amountInput.value);
  if (isNaN(amount) || amount < 0) {
    showError("Please enter a valid amount (0 or more).");
    return;
  }

  const from = fromSelect.value;
  const to = toSelect.value;

  convertBtn.disabled = true;
  convertBtn.textContent = "Converting...";

  try {
    const data = await fetchRates(from);
    const rate = data.rates[to];
    if (rate === undefined) throw new Error("Rate not available");

    resultFrom.textContent = formatMoney(amount, from) + " =";
    resultTo.textContent = formatMoney(amount * rate, to);
    resultRate.textContent = `1 ${from} = ${rate.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${to}`;
    resultBox.hidden = false;

    updatedEl.textContent = "Rates last updated: " +
      new Date(data.time_last_update_utc).toLocaleString();
  } catch (err) {
    showError("Could not fetch exchange rates. Check your internet connection and try again.");
  } finally {
    convertBtn.disabled = false;
    convertBtn.textContent = "Convert";
  }
}

async function init() {
  try {
    const data = await fetchRates("USD");
    const codes = Object.keys(data.rates).sort();
    fillSelect(fromSelect, codes, "INR");
    fillSelect(toSelect, codes, "USD");
    convert();
  } catch (err) {
    showError("Could not load currency list. Check your internet connection and refresh.");
    convertBtn.disabled = true;
  }
}

form.addEventListener("submit", e => {
  e.preventDefault();
  convert();
});

swapBtn.addEventListener("click", () => {
  const temp = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = temp;
  convert();
});

fromSelect.addEventListener("change", convert);
toSelect.addEventListener("change", convert);

init();
