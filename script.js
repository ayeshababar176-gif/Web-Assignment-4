"use strict";
// ---- Menu data (array of objects) ----
const menu = [
  { category: "Burger",   options: [["Zinger", 450], ["Beef", 550], ["Chicken", 350], ["None", 0]] },
  { category: "Pizza",    options: [["Small", 600], ["Medium", 950], ["Large", 1400], ["None", 0]] },
  { category: "Fries",    options: [["Regular", 150], ["Loaded", 350], ["Cheese", 300], ["None", 0]] },
  { category: "Beverage", options: [["Pepsi", 100], ["Juice", 200], ["Shake", 300], ["None", 0]] },
  { category: "Dessert",  options: [["Ice Cream", 250], ["Brownie", 300], ["Cake", 350], ["None", 0]] },
  { category: "Sauce",    options: [["Garlic", 50], ["Mayo", 40], ["BBQ", 60], ["None", 0]] }
];
const DELIVERY_CHARGE = 200;
let orderConfirmed = false;

const $ = (id) => document.getElementById(id);
const money = (n) => "Rs. " + n.toLocaleString("en-US");

// ---- Build the menu from the array ----
function buildMenu() {
  const box = $("menu-container");
  for (let i = 0; i < menu.length; i++) {
    const fs = document.createElement("fieldset");
    const lg = document.createElement("legend");
    lg.textContent = menu[i].category;
    fs.appendChild(lg);
    const grid = document.createElement("div");
    grid.className = "opts";
    for (let j = 0; j < menu[i].options.length; j++) {
      const [name, price] = menu[i].options[j];
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = menu[i].category;
      radio.value = j;                       // index of the option
      radio.checked = name === "None";       // None selected by default
      label.appendChild(radio);
      label.appendChild(document.createTextNode(" " + name + " (" + price.toLocaleString("en-US") + ")"));
      grid.appendChild(label);
    }
    fs.appendChild(grid);
    box.appendChild(fs);
  }
}

// ---- Reading the current selection ----
function getSelections() {
  const picks = [];
  for (let i = 0; i < menu.length; i++) {
    const checked = document.querySelector('input[name="' + menu[i].category + '"]:checked');
    const [name, price] = menu[i].options[Number(checked.value)];
    if (price > 0 || name !== "None") { if (name !== "None") { picks.push({ category: menu[i].category, name: name, price: price }); } }
  }
  return picks;
}

function getQuantity() {
  const text = $("qty").value.trim();
  const n = Number(text);
  if (text === "" || !Number.isInteger(n) || n < 1 || n > 10) { return null; }
  return n;
}

// ---- Calculations ----
function calcDiscountRate(subtotal) {
  if (subtotal >= 4000) { return 0.15; }
  else if (subtotal >= 2000) { return 0.10; }
  return 0;
}

function calcBill(picks, qty, orderType) {
  let perMeal = 0;
  for (let i = 0; i < picks.length; i++) { perMeal += picks[i].price; }
  const subtotal = perMeal * qty;
  const rate = calcDiscountRate(subtotal);
  const discount = Math.round(subtotal * rate);
  const delivery = orderType === "Home Delivery" ? DELIVERY_CHARGE : 0;
  return { subtotal: subtotal, rate: rate, discount: discount, delivery: delivery, final: subtotal - discount + delivery };
}

function updateSubtotal() {
  const qty = getQuantity();
  const picks = getSelections();
  let perMeal = 0;
  for (let i = 0; i < picks.length; i++) { perMeal += picks[i].price; }
  $("live-subtotal").textContent = qty === null ? "Enter 1 to 10 meals" : money(perMeal * qty);
}

// ---- Part A: customer validation ----
function setErr(field, msg) {
  $("err-" + field).textContent = msg;
  $(field).classList.toggle("invalid", msg !== "");
}

function validateCustomer() {
  let ok = true;
  const name = $("cname").value.trim();
  const phone = $("phone").value.trim();
  let m = "";
  if (name === "") { m = "Enter the customer name."; }
  else if (!/^[A-Za-z .'-]{2,}$/.test(name)) { m = "Use letters only (at least 2)."; }
  setErr("cname", m); if (m) { ok = false; }
  m = "";
  if (phone === "") { m = "Enter a contact number."; }
  else if (!/^03\d{2}-?\d{7}$/.test(phone)) { m = "Use the format 0300-1234567."; }
  setErr("phone", m); if (m) { ok = false; }
  m = $("otype").value === "" ? "Select an order type." : "";
  setErr("otype", m); if (m) { ok = false; }
  return ok;
}

// ---- Modal ----
function openModal() {
  const qty = getQuantity();
  const picks = getSelections();
  const bill = calcBill(picks, qty, $("otype").value);
  $("m-customer").textContent = "Customer: " + $("cname").value.trim() + "   Contact: " + $("phone").value.trim();
  $("m-type").textContent = "Order type: " + $("otype").value + "   Meals: " + qty;
  const body = $("m-items");
  body.textContent = "";
  for (let i = 0; i < picks.length; i++) {
    const tr = document.createElement("tr");
    [i + 1, picks[i].category, picks[i].name, picks[i].price.toLocaleString("en-US"), (picks[i].price * qty).toLocaleString("en-US")]
      .forEach(function (v) { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
    body.appendChild(tr);
  }
  $("m-subtotal").textContent = bill.subtotal.toLocaleString("en-US");
  $("m-discount-label").textContent = "Discount (" + Math.round(bill.rate * 100) + "%)";
  $("m-discount").textContent = (bill.discount > 0 ? "\u2212" : "") + bill.discount.toLocaleString("en-US");
  $("m-delivery").textContent = bill.delivery.toLocaleString("en-US");
  $("m-final").textContent = money(bill.final);
  $("m-confirm").hidden = true;
  $("confirm-btn").disabled = false;
  orderConfirmed = false;
  $("modal").hidden = false;
  $("confirm-btn").focus();
}

function closeModal() {
  $("modal").hidden = true;
  if (orderConfirmed) { resetMenu(); }
  $("place-btn").focus();
}

function resetMenu() {
  $("menu-form").reset();
  $("err-order").textContent = "";
  $("err-qty").textContent = "";
  $("qty").classList.remove("invalid");
  updateSubtotal();
}

// ---- Events ----
buildMenu();

$("customer-form").addEventListener("submit", function (e) {
  e.preventDefault();
  if (validateCustomer()) {
    $("menu-section").hidden = false;
    $("menu-section").scrollIntoView({ behavior: "smooth" });
  }
});

$("menu-container").addEventListener("change", updateSubtotal);
$("qty").addEventListener("input", updateSubtotal);

$("menu-form").addEventListener("submit", function (e) {
  e.preventDefault();
  $("err-order").textContent = "";
  if (!validateCustomer()) { $("err-order").textContent = "Please fix your details above first."; return; }
  if (getQuantity() === null) {
    $("err-qty").textContent = "Enter a whole number from 1 to 10.";
    $("qty").classList.add("invalid");
    return;
  }
  $("err-qty").textContent = ""; $("qty").classList.remove("invalid");
  if (getSelections().length === 0) {
    $("err-order").textContent = "Choose at least one item. Every category is set to None.";
    return;
  }
  openModal();
});

// form.reset() restores the defaults (None, quantity 1); update the subtotal after it
$("reset-btn").addEventListener("click", resetMenu);
$("menu-form").addEventListener("reset", function () { setTimeout(updateSubtotal, 0); });

$("modify-btn").addEventListener("click", closeModal);
$("modal-x").addEventListener("click", closeModal);
$("modal").addEventListener("click", function (e) { if (e.target === $("modal")) { closeModal(); } });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("modal").hidden) { closeModal(); } });

$("confirm-btn").addEventListener("click", function () {
  orderConfirmed = true;
  $("confirm-btn").disabled = true;
  const msg = $("m-confirm");
  msg.textContent = "Thank you, " + $("cname").value.trim() + "! Your order is confirmed. Total payable: " + $("m-final").textContent + ".";
  msg.hidden = false;
});

updateSubtotal();
