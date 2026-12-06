// Calculator - HTML, CSS, JavaScript
// Singh Vivek Sunilkumar (202401110015)

const form = document.getElementById('calculator');
const keys = document.getElementById('keys');
const display = document.getElementById('display');
const expression = document.getElementById('expression');
const message = document.getElementById('message');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');

const MAX_DIGITS = 15;
const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };

// state of the calculator
let current = '0';       // number being typed (string)
let previous = null;     // first number (number)
let operator = null;     // '+', '-', '*' or '/'
let justCalculated = false;
let hasError = false;
let history = [];
let messageTimer = null;

// ---------- helpers ----------

function formatNumber(num) {
  // remove floating point noise like 0.1 + 0.2 = 0.30000000000000004
  num = parseFloat(num.toPrecision(12));

  if (Math.abs(num) >= 1e15 || (Math.abs(num) < 1e-9 && num !== 0)) {
    // 9.999999980e+17 -> 9.99999998e+17
    return num.toExponential(9).replace(/\.?0+e/, 'e');
  }
  return String(num);
}

function calculate(a, op, b) {
  let result;
  switch (op) {
    case '+': result = a + b; break;
    case '-': result = a - b; break;
    case '*': result = a * b; break;
    case '/':
      if (b === 0) {
        throw new Error('Cannot divide by zero');
      }
      result = a / b;
      break;
    default:
      throw new Error('Unknown operator');
  }

  if (!isFinite(result)) {
    throw new Error('Result is too large');
  }
  return result;
}

function showMessage(text) {
  message.textContent = text;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    message.textContent = '';
  }, 2000);
}

function digitCount(str) {
  return str.replace('-', '').replace('.', '').length;
}

// ---------- update the screen ----------

function updateDisplay() {
  let text;
  if (hasError) {
    text = 'Error';
  } else if (current === '' && previous !== null) {
    text = formatNumber(previous);
  } else {
    text = current;
  }
  display.value = text;

  // make the font smaller for long numbers
  display.classList.remove('small', 'tiny', 'error');
  if (text.length > 15) {
    display.classList.add('tiny');
  } else if (text.length > 11) {
    display.classList.add('small');
  }
  if (hasError) display.classList.add('error');

  // show the operator that is selected
  document.querySelectorAll('.key.op').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.op === operator && current === '');
  });
}

function setExpression(text) {
  expression.value = text;
}

// ---------- actions ----------

function inputDigit(digit) {
  if (hasError) allClear();

  if (justCalculated) {
    current = '0';
    setExpression('');
    justCalculated = false;
  }

  if (digitCount(current) >= MAX_DIGITS) {
    showMessage('Maximum ' + MAX_DIGITS + ' digits allowed');
    return;
  }

  if (current === '0' || current === '') {
    current = digit;
  } else if (current === '-0') {
    current = '-' + digit;
  } else {
    current += digit;
  }
  updateDisplay();
}

function inputDecimal() {
  if (hasError) allClear();

  if (justCalculated) {
    current = '0';
    setExpression('');
    justCalculated = false;
  }

  if (current === '') {
    current = '0.';
  } else if (current.includes('.')) {
    showMessage('Number already has a decimal point');
    return;
  } else {
    current += '.';
  }
  updateDisplay();
}

function chooseOperator(op) {
  if (hasError) {
    showMessage('Press AC or a number to start again');
    return;
  }

  // operator pressed twice -> just change it
  if (current === '' && previous !== null) {
    operator = op;
    setExpression(formatNumber(previous) + ' ' + symbols[op]);
    updateDisplay();
    return;
  }

  const value = parseFloat(current);
  if (current === '-' || isNaN(value)) {
    showMessage('Enter a number first');
    return;
  }

  if (previous === null) {
    previous = value;
  } else {
    // chain: 2 + 3 + ... -> work out 2 + 3 first
    try {
      previous = calculate(previous, operator, value);
    } catch (err) {
      return showError(err.message);
    }
  }

  operator = op;
  current = '';
  justCalculated = false;
  setExpression(formatNumber(previous) + ' ' + symbols[op]);
  updateDisplay();
}

function equals() {
  if (hasError) return;

  if (operator === null) {
    showMessage('Choose an operation first');
    return;
  }
  if (current === '') {
    showMessage('Enter the second number');
    return;
  }

  const a = previous;
  const b = parseFloat(current);
  let result;
  try {
    result = calculate(a, operator, b);
  } catch (err) {
    setExpression(formatNumber(a) + ' ' + symbols[operator] + ' ' + formatNumber(b) + ' =');
    return showError(err.message);
  }

  const line = formatNumber(a) + ' ' + symbols[operator] + ' ' + formatNumber(b);
  setExpression(line + ' =');
  addToHistory(line, formatNumber(result));

  current = formatNumber(result);
  previous = null;
  operator = null;
  justCalculated = true;
  updateDisplay();
}

function percent() {
  if (hasError || current === '' || current === '-') {
    showMessage('Enter a number first');
    return;
  }

  let value = parseFloat(current);

  // 200 + 10% -> 200 + 20,  200 x 10% -> 200 x 0.1,  50% -> 0.5
  if (previous !== null && (operator === '+' || operator === '-')) {
    value = previous * value / 100;
  } else {
    value = value / 100;
  }

  current = formatNumber(value);
  updateDisplay();
}

function clearEntry() {
  // C: clears only the number being typed
  if (hasError) return allClear();
  current = operator ? '' : '0';
  justCalculated = false;
  updateDisplay();
}

function allClear() {
  // AC: resets everything
  current = '0';
  previous = null;
  operator = null;
  justCalculated = false;
  hasError = false;
  setExpression('');
  message.textContent = '';
  updateDisplay();
}

function backspace() {
  if (hasError) return allClear();
  if (justCalculated) {
    setExpression('');
    justCalculated = false;
    return;
  }
  if (current === '') return;

  current = current.slice(0, -1);
  if (current === '' || current === '-') {
    current = operator ? '' : '0';
  }
  updateDisplay();
}

function showError(text) {
  hasError = true;
  previous = null;
  operator = null;
  current = '0';
  showMessage(text);
  updateDisplay();
}

// ---------- history ----------

function addToHistory(line, result) {
  history.unshift({ line, result });
  if (history.length > 8) history.pop();
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';

  if (history.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No calculations yet';
    historyList.appendChild(li);
    return;
  }

  history.forEach(item => {
    const li = document.createElement('li');
    li.title = 'Click to use this result';
    li.innerHTML = item.line + ' = <b></b>';
    li.querySelector('b').textContent = item.result;
    li.addEventListener('click', () => {
      allClear();
      current = item.result;
      justCalculated = true;
      updateDisplay();
    });
    historyList.appendChild(li);
  });
}

// ---------- events ----------

// one listener for all buttons (event delegation)
keys.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || btn.type === 'submit') return;

  if (btn.dataset.num !== undefined) {
    inputDigit(btn.dataset.num);
  } else if (btn.dataset.op) {
    chooseOperator(btn.dataset.op);
  } else {
    switch (btn.dataset.action) {
      case 'decimal': inputDecimal(); break;
      case 'percent': percent(); break;
      case 'clear': clearEntry(); break;
      case 'all-clear': allClear(); break;
      case 'backspace': backspace(); break;
    }
  }
});

// "=" is the submit button of the form
form.addEventListener('submit', e => {
  e.preventDefault();
  equals();
});

// keyboard support
document.addEventListener('keydown', e => {
  const k = e.key;
  let btn = null;

  if (/^[0-9]$/.test(k)) {
    inputDigit(k);
    btn = document.querySelector('[data-num="' + k + '"]');
  } else if (k === '.' || k === ',') {
    inputDecimal();
    btn = document.querySelector('[data-action="decimal"]');
  } else if (['+', '-', '*', '/'].includes(k)) {
    e.preventDefault(); // stop "/" from opening quick find in Firefox
    chooseOperator(k);
    btn = document.querySelector('[data-op="' + k + '"]');
  } else if (k === 'x' || k === 'X') {
    chooseOperator('*');
    btn = document.querySelector('[data-op="*"]');
  } else if (k === '%') {
    percent();
    btn = document.querySelector('[data-action="percent"]');
  } else if (k === 'Enter' || k === '=') {
    e.preventDefault();
    equals();
    btn = document.querySelector('.key.equals');
  } else if (k === 'Backspace') {
    backspace();
    btn = document.querySelector('[data-action="backspace"]');
  } else if (k === 'Escape') {
    allClear();
    btn = document.querySelector('[data-action="all-clear"]');
  } else if (k === 'Delete') {
    clearEntry();
    btn = document.querySelector('[data-action="clear"]');
  }

  // small press effect on the button
  if (btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 120);
  }
});

clearHistoryBtn.addEventListener('click', () => {
  history = [];
  renderHistory();
});

updateDisplay();
