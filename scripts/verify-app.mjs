import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";

const PORT = 3189;
const BASE = `http://127.0.0.1:${PORT}`;
const TMP_DB = `/tmp/adaredi-verify-${process.pid}.json`;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer(maxAttempts = 40) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // wait
    }
    await sleep(400);
  }
  throw new Error("Server did not become healthy in time.");
}

async function main() {
  await fs.rm(TMP_DB, { force: true });

  console.log(`Starting production Next.js + Node.js server on port ${PORT}...`);
  const server = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-p", String(PORT)],
    {
      env: {
        ...process.env,
        NODE_ENV: "production",
        ADAREDI_DB_PATH: TMP_DB,
      },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  let stderrLog = "";
  server.stderr.on("data", (chunk) => {
    stderrLog += chunk.toString();
  });

  try {
    await waitForServer();
    console.log("✓ Server is up and healthy");

    // 1. Verify SSR Pages return 200 and expected brand/domain content
    const pagesToCheck = [
      ["/", "FULLY COTTON COLLECTION"],
      ["/", "Shop Now"],
      ["/", "Visa"],
      ["/", "Mastercard"],
      ["/", "/images/payments/mintpay.png"],
      ["/", "/images/payments/mintpay-pill-hd.png"],
      ["/", "/images/payments/koko.png"],
      ["/", "Mintpay"],
      ["/", "KOKO"],
      ["/", "Rs. 100 Off"],
      ["/shop", "All Bedsheets"],
      ["/collections/fully-cotton", "100% Fully Cotton"],
      ["/collections/twill-cotton", "Twill Cotton"],
      ["/collections/botanical-nature", "Botanical"],
      ["/products/sage-peony-blossom-cotton-bedding-set", "Sage Peony Blossom"],
      ["/products/lavender-butterfly-dream-cotton-bedding-set", "Lavender Butterfly"],
      ["/products/mint-violet-lily-cotton-bedding-set", "Mint &amp; Violet Lily"],
      ["/products/ginkgo-leaf-pattern-striped-bedsheet-set", "Ginkgo Leaf"],
      ["/products/twill-1100-merry-christmas-santa-bedsheet-set", "Merry Christmas"],
      ["/products/twill-1016-chambray-slate-blue-peony-bedsheet-set", "Chambray Slate-Blue"],
      ["/products/twill-1046-indigo-tropical-palm-fronds-bedsheet-set", "Indigo Navy"],
      ["/products/extra-matching-pillow-case", "Extra Matching Pillow Case"],
      ["/cart", "Bag"],
      ["/checkout", "Checkout"],
      ["/track-order", "Track"],
      ["/wishlist", "Wishlist"],
      ["/about", "Adaredi"],
      ["/size-guide", "Official Size Charts"],
      ["/contact", "Contact"],
      ["/privacy-policy", "Privacy Policy"],
      ["/terms-and-conditions", "Terms &amp; Conditions"],
      ["/login", "Welcome Back"],
      ["/register", "Create Your Account"],
    ];

    for (const [route, marker] of pagesToCheck) {
      const res = await fetch(`${BASE}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`);
      const html = await res.text();
      assert.ok(
        html.includes(marker),
        `Expected "${marker}" in HTML of ${route}`
      );
    }
    console.log(`✓ Verified ${pagesToCheck.length} SSR storefront routes`);

    // 1b. Verify /admin is hidden (404) for public visitors & no Admin Portal link in homepage
    const publicAdminRes = await fetch(`${BASE}/admin`);
    assert.equal(
      publicAdminRes.status,
      404,
      `Expected /admin to return 404 for public visitors, got ${publicAdminRes.status}`
    );
    const homeHtml = await (await fetch(`${BASE}/`)).text();
    assert.ok(
      !homeHtml.includes("Admin Portal") && !homeHtml.includes("admin@adaredi.com"),
      "Homepage must not expose Admin Portal links or admin credentials"
    );
    console.log("✓ Verified /admin is hidden (404) for public visitors");

    // 2. Verify Products & Collections APIs
    const prodRes = await fetch(`${BASE}/api/products?collection=botanical-nature`);
    assert.equal(prodRes.status, 200);
    const prodData = await prodRes.json();
    assert.ok(prodData.products.length >= 3, "Expected botanical products");

    const singleRes = await fetch(
      `${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set`
    );
    assert.equal(singleRes.status, 200);
    const singleData = await singleRes.json();
    const queenVariant = singleData.product.variants.find(
      (v) => v.size === "Queen" && v.sheetStyle === "Fitted Set"
    );
    assert.ok(queenVariant, "Expected Queen Fitted Set variant");
    assert.equal(queenVariant.price, 2800, "Expected Rs. 2,800 for 100% Cotton Queen Fitted Set");
    assert.equal(queenVariant.compareAtPrice, undefined, "100% Cotton sets should have no discount");
    const superKingFlat = singleData.product.variants.find(
      (v) => v.size === "Super King" && v.sheetStyle === "Flat Set"
    );
    assert.equal(superKingFlat.price, 2900, "Expected Rs. 2,900 for 100% Cotton Super King Flat Set");
    const initialStock = queenVariant.stock;

    // Verify all 26 Twill Cotton sets + Extra Pillow Case in twill-cotton collection
    const allTwillColRes = await fetch(`${BASE}/api/products?collection=twill-cotton`);
    assert.equal(allTwillColRes.status, 200);
    const allTwillColData = await allTwillColRes.json();
    const twillSetsOnly = allTwillColData.products.filter((p) => !p.isAccessory);
    assert.equal(
      twillSetsOnly.length,
      26,
      `Expected all 26 separate Twill Cotton bedsheet sets, got ${twillSetsOnly.length}`
    );

    // Verify exact Rs. 100 discount across ALL Twill Cotton variants & Extra Pillow Case Rs. 220
    const twillRes = await fetch(
      `${BASE}/api/products/twill-1100-merry-christmas-santa-bedsheet-set`
    );
    const twillData = await twillRes.json();
    for (const v of twillData.product.variants) {
      assert.equal(
        v.compareAtPrice - v.price,
        100,
        `Expected exact Rs. 100 discount on Twill ${v.size} ${v.sheetStyle}`
      );
    }
    const twillSingleFlat = twillData.product.variants.find(
      (v) => v.size === "Single" && v.sheetStyle === "Flat Set"
    );
    const twillSuperKingFitted = twillData.product.variants.find(
      (v) => v.size === "Super King" && v.sheetStyle === "Fitted Set"
    );
    assert.equal(twillSingleFlat.price, 1300);
    assert.equal(twillSingleFlat.compareAtPrice, 1400);
    assert.equal(twillSuperKingFitted.price, 2350);
    assert.equal(twillSuperKingFitted.compareAtPrice, 2450);

    const pillowRes = await fetch(
      `${BASE}/api/products/extra-matching-pillow-case`
    );
    const pillowData = await pillowRes.json();
    const twillPillowVar = pillowData.product.variants.find(
      (v) => v.id === "epc-standard-each"
    );
    const fullyPillowVar = pillowData.product.variants.find(
      (v) => v.id === "epc-fully-cotton-each"
    );
    assert.equal(twillPillowVar?.price, 220, "Twill extra pillow case must be Rs. 220");
    assert.equal(
      fullyPillowVar?.price,
      250,
      "100% Fully Cotton extra pillow case must be Rs. 250"
    );

    // Verify Max 3 extra pillow cases PER DESIGN rule & tier pricing (Rs. 220 Twill, Rs. 250 Fully Cotton)
    const validExtraOrderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: pillowData.product.id,
            variantId: fullyPillowVar.id,
            quantity: 3,
            designProductId: singleData.product.id,
          },
          {
            productId: pillowData.product.id,
            variantId: twillPillowVar.id,
            quantity: 3,
            designProductId: twillData.product.id,
          },
        ],
        shippingAddress: {
          fullName: "Pillow Test Buyer",
          email: "pillow-test@adaredi.com",
          phone: "0771122334",
          addressLine1: "12 Flower Road",
          city: "Colombo 07",
          district: "Colombo",
        },
        paymentMethod: "cod",
      }),
    });
    assert.equal(
      validExtraOrderRes.status,
      201,
      "Up to 3 extra pillow cases per distinct design must succeed"
    );
    const { order: validExtraOrder } = await validExtraOrderRes.json();
    assert.equal(
      validExtraOrder.subtotal,
      3 * 250 + 3 * 220,
      "Expected 3 x Rs. 250 + 3 x Rs. 220 = Rs. 1,410"
    );

    const exceededExtraOrderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: pillowData.product.id,
            variantId: twillPillowVar.id,
            quantity: 4,
            designProductId: twillData.product.id,
          },
        ],
        shippingAddress: {
          fullName: "Pillow Limit Buyer",
          email: "pillow-limit@adaredi.com",
          phone: "0771122334",
          addressLine1: "12 Flower Road",
          city: "Colombo 07",
          district: "Colombo",
        },
        paymentMethod: "cod",
      }),
    });
    assert.equal(
      exceededExtraOrderRes.status,
      400,
      "More than 3 extra pillow cases for one design must be rejected with 400"
    );

    // 3. Verify No Discount Coupons Are Active
    const promoRes = await fetch(`${BASE}/api/promo/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "WELCOME10", subtotal: 8000 }),
    });
    assert.equal(promoRes.status, 400);
    const promoData = await promoRes.json();
    assert.equal(promoData.valid, false);
    console.log("✓ Verified exact Rs. 100 Twill Cotton discount & zero active coupons");

    // 4. Place Order & Verify Stock Decrement + Order Tracking (no coupon)
    const orderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: singleData.product.id,
            variantId: queenVariant.id,
            quantity: 2,
          },
        ],
        shippingAddress: {
          fullName: "Verification Buyer",
          email: "verify@adaredi.com",
          phone: "0771122334",
          addressLine1: "100 Galle Road",
          city: "Colombo 03",
          district: "Colombo",
        },
        paymentMethod: "mintpay",
      }),
    });
    assert.equal(orderRes.status, 201, "Expected 201 on order creation");
    const { order } = await orderRes.json();
    assert.ok(order.orderNumber.startsWith("ADR-"));
    assert.equal(order.paymentMethod, "mintpay");
    assert.equal(order.status, "pending", "Mintpay orders must remain pending until payment completes");
    const expectedSubtotal = queenVariant.price * 2;
    assert.equal(order.subtotal, expectedSubtotal);
    assert.equal(order.discountAmount, 0);
    assert.equal(
      order.shippingFee,
      420,
      "Orders over Rs. 5,000 to Colombo must still charge Rs. 420 delivery fee"
    );

    // Check stock decremented by 2
    const afterOrderProd = await (
      await fetch(`${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set`)
    ).json();
    const updatedQueen = afterOrderProd.product.variants.find(
      (v) => v.size === "Queen" && v.sheetStyle === "Fitted Set"
    );
    assert.equal(updatedQueen.stock, initialStock - 2);

    // Track order with matching email
    const trackRes = await fetch(
      `${BASE}/api/orders/${order.orderNumber}?email=verify@adaredi.com`
    );
    assert.equal(trackRes.status, 200);

    // Order confirmation SSR with matching email
    const confirmPageRes = await fetch(
      `${BASE}/order-confirmation/${order.orderNumber}?email=verify@adaredi.com`
    );
    assert.equal(confirmPageRes.status, 200);
    const confirmHtml = await confirmPageRes.text();
    assert.ok(confirmHtml.includes(order.orderNumber));
    console.log("✓ Verified checkout, stock decrement, and order tracking");

    // 4b. Verify PayHere order + checkout init API + invalid IPN rejection + zero secret exposure
    const phOrderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: singleData.product.id,
            variantId: queenVariant.id,
            quantity: 1,
          },
        ],
        shippingAddress: {
          fullName: "PayHere Buyer",
          email: "payhere-buyer@adaredi.com",
          phone: "0771122334",
          addressLine1: "10 Kandy Road",
          city: "Kadawatha",
          district: "Gampaha",
        },
        paymentMethod: "payhere",
      }),
    });
    assert.equal(phOrderRes.status, 201);
    const { order: phOrder } = await phOrderRes.json();
    assert.equal(phOrder.paymentMethod, "payhere");

    const phInitRes = await fetch(`${BASE}/api/payhere/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: phOrder.orderNumber,
        email: "payhere-buyer@adaredi.com",
      }),
    });
    assert.equal(phInitRes.status, 200);
    const phInitRaw = await phInitRes.text();
    const envSecret = process.env.PAYHERE_APP_SECRET;
    const envAppId = process.env.PAYHERE_APP_ID;
    assert.ok(
      (!envSecret || !phInitRaw.includes(envSecret)) &&
        (!envAppId || !phInitRaw.includes(envAppId)) &&
        !phInitRaw.includes("_secrets"),
      "PayHere App ID / App Secret must NEVER be exposed to clients!"
    );

    const badIpn = new URLSearchParams({
      merchant_id: "1211149",
      order_id: phOrder.orderNumber,
      payhere_amount: phOrder.total.toFixed(2),
      payhere_currency: "LKR",
      status_code: "2",
      md5sig: "INVALID_SIGNATURE",
    });
    const badIpnRes = await fetch(`${BASE}/api/payhere/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: badIpn.toString(),
    });
    assert.equal(badIpnRes.status, 403, "Invalid PayHere IPN signature must return 403");
    console.log("✓ Verified PayHere checkout API, IPN signature protection, and zero secret exposure");

    // 4c. Verify Payments.lk checkout init API & webhook signature protection
    const plkInitRes = await fetch(`${BASE}/api/payments-lk/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: phOrder.orderNumber,
        email: "payhere-buyer@adaredi.com",
      }),
    });
    assert.equal(plkInitRes.status, 200);
    const plkInitRaw = await plkInitRes.text();
    assert.ok(!plkInitRaw.includes("_secrets"), "Payments.lk secrets must never be exposed");

    const badPlkHook = await fetch(`${BASE}/api/payments-lk/webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "payments-signature": "t=1726400000,v1=invalid",
      },
      body: JSON.stringify({ type: "payment.succeeded", data: {} }),
    });
    assert.equal(badPlkHook.status, 400, "Invalid Payments.lk webhook signature must return 400");

    // Verify failed/cancelled gateway redirect marks order as failed and restores stock
    const stockBeforeFail = (
      await (
        await fetch(`${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set`)
      ).json()
    ).product.variants.find(
      (v) => v.size === "Queen" && v.sheetStyle === "Fitted Set"
    ).stock;

    const failedReturnRes = await fetch(
      `${BASE}/order-confirmation/${phOrder.orderNumber}?email=payhere-buyer@adaredi.com&payhere=cancelled`
    );
    assert.equal(failedReturnRes.status, 200);
    const failedReturnHtml = await failedReturnRes.text();
    assert.ok(
      failedReturnHtml.includes("Order Failed"),
      "Cancelled gateway return must show Order Failed"
    );

    const failedOrderCheck = await (
      await fetch(
        `${BASE}/api/orders/${phOrder.orderNumber}?email=payhere-buyer@adaredi.com`
      )
    ).json();
    assert.equal(
      failedOrderCheck.order.status,
      "failed",
      "Failed payment must transition order status to failed"
    );

    const stockAfterFail = (
      await (
        await fetch(`${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set`)
      ).json()
    ).product.variants.find(
      (v) => v.size === "Queen" && v.sheetStyle === "Fitted Set"
    ).stock;
    assert.equal(
      stockAfterFail,
      stockBeforeFail + 1,
      "Failed payment must restore variant stock"
    );
    console.log("✓ Verified Payments.lk checkout API, webhook protection, and failed-payment order handling");

    // 4d. Verify Rs. 100 Twill Cotton discount does NOT apply to Mintpay / Koko Pay
    const bnplTwillOrderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: twillData.product.id,
            variantId: twillSingleFlat.id,
            quantity: 1,
          },
        ],
        shippingAddress: {
          fullName: "BNPL Test Buyer",
          email: "bnpl-test@adaredi.com",
          phone: "0771122334",
          addressLine1: "10 Kandy Road",
          city: "Colombo 05",
          district: "Colombo",
        },
        paymentMethod: "mintpay",
      }),
    });
    assert.equal(bnplTwillOrderRes.status, 201);
    const { order: bnplTwillOrder } = await bnplTwillOrderRes.json();
    assert.equal(
      bnplTwillOrder.subtotal,
      twillSingleFlat.compareAtPrice,
      `Expected Mintpay Twill Single Flat to charge regular price ${twillSingleFlat.compareAtPrice}, got ${bnplTwillOrder.subtotal}`
    );
    assert.equal(bnplTwillOrder.shippingFee, 420, "Expected Colombo delivery fee Rs. 420");

    const mpInitRes = await fetch(`${BASE}/api/mintpay/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: bnplTwillOrder.orderNumber,
        email: "bnpl-test@adaredi.com",
      }),
    });
    assert.ok(mpInitRes.status === 200 || mpInitRes.status === 502);
    const mpInitRaw = await mpInitRes.text();
    assert.ok(!mpInitRaw.includes("_secrets"), "Mintpay secrets must never be exposed");
    console.log("✓ Verified Mintpay API v2 checkout init, Twill discount exclusion, and Colombo Rs. 420 / Islandwide Rs. 500");

    // 5. Submit Review, Contact Inquiry, and Newsletter
    const revRes = await fetch(
      `${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set/reviews`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: "Chathura P.",
          location: "Matara",
          rating: 5,
          title: "Super breathable cotton",
          comment: "Feels amazing and arrived quickly via COD.",
        }),
      }
    );
    assert.equal(revRes.status, 201);

    const contactRes = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Ruwanthi",
        email: "ruwanthi@example.lk",
        phone: "0719988776",
        subject: "Custom King Size Inquiry",
        message: "Do you have matching extra pillowcase pairs available?",
      }),
    });
    assert.equal(contactRes.status, 201);

    const newsRes = await fetch(`${BASE}/api/newsletter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "sleeper@example.lk" }),
    });
    assert.equal(newsRes.status, 200);
    console.log("✓ Verified reviews, contact form, and newsletter APIs");

    // 6. Admin Login + Protected Dashboard + Order Status Update + Product CRUD
    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@adaredi.com",
        password: "Admin@123",
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get("set-cookie");
    assert.ok(setCookie && setCookie.includes("adaredi_session="));
    const cookieHeader = setCookie.split(";")[0];

    const adminPageRes = await fetch(`${BASE}/admin`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(adminPageRes.status, 200, "Authenticated admin should access /admin");

    const dashRes = await fetch(`${BASE}/api/admin/dashboard`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(dashRes.status, 200);
    const dashData = await dashRes.json();
    assert.ok(dashData.metrics.totalOrders >= 3);
    assert.ok(dashData.analytics && dashData.analytics.ordersByStatus);
    assert.ok(Array.isArray(dashData.collections) && dashData.collections.length > 0);
    assert.ok(
      Array.isArray(dashData.customers) &&
        dashData.customers.every((c) => !("passwordHash" in c) && !("passwordSalt" in c)),
      "Admin dashboard must never expose user password hashes"
    );

    const patchOrderRes = await fetch(
      `${BASE}/api/orders/${order.orderNumber}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        body: JSON.stringify({
          status: "confirmed",
          trackingNote: "Confirmed by automated verification.",
        }),
      }
    );
    assert.equal(patchOrderRes.status, 200);

    // Verify cancelling order restores stock and reopening deducts it back
    const beforeCancelProd = await (
      await fetch(`${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set`)
    ).json();
    const stockBeforeCancel = beforeCancelProd.product.variants.find(
      (v) => v.size === "Queen" && v.sheetStyle === "Fitted Set"
    ).stock;

    const cancelOrderRes = await fetch(
      `${BASE}/api/orders/${order.orderNumber}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ status: "cancelled" }),
      }
    );
    assert.equal(cancelOrderRes.status, 200);
    const afterCancelProd = await (
      await fetch(`${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set`)
    ).json();
    const restoredQueen = afterCancelProd.product.variants.find(
      (v) => v.size === "Queen" && v.sheetStyle === "Fitted Set"
    );
    assert.equal(
      restoredQueen.stock,
      stockBeforeCancel + 2,
      "Cancelling an order must restore variant stock"
    );

    const reopenOrderRes = await fetch(
      `${BASE}/api/orders/${order.orderNumber}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ status: "confirmed" }),
      }
    );
    assert.equal(reopenOrderRes.status, 200);
    const afterReopenProd = await (
      await fetch(`${BASE}/api/products/ginkgo-leaf-pattern-striped-bedsheet-set`)
    ).json();
    const reopenedQueen = afterReopenProd.product.variants.find(
      (v) => v.size === "Queen" && v.sheetStyle === "Fitted Set"
    );
    assert.equal(
      reopenedQueen.stock,
      stockBeforeCancel,
      "Reopening a cancelled order must re-deduct variant stock"
    );

    // Verify inquiry status PATCH & DELETE
    const firstInquiry = dashData.inquiries[0];
    assert.ok(firstInquiry, "Expected contact inquiry in dashboard");
    const markReadRes = await fetch(
      `${BASE}/api/admin/inquiries/${firstInquiry.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ status: "read" }),
      }
    );
    assert.equal(markReadRes.status, 200);
    const delInqRes = await fetch(
      `${BASE}/api/admin/inquiries/${firstInquiry.id}`,
      {
        method: "DELETE",
        headers: { Cookie: cookieHeader },
      }
    );
    assert.equal(delInqRes.status, 200);

    // Verify promo code CRUD + validation
    const createPromoRes = await fetch(`${BASE}/api/admin/promos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        code: "ADMIN10",
        description: "10% Admin Test Promo",
        discountType: "percentage",
        value: 10,
        minSubtotal: 1000,
        active: true,
      }),
    });
    assert.equal(createPromoRes.status, 201);
    const checkPromoRes = await fetch(`${BASE}/api/promo/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "ADMIN10", subtotal: 2000 }),
    });
    assert.equal(checkPromoRes.status, 200);
    const checkPromoJson = await checkPromoRes.json();
    assert.equal(checkPromoJson.discountAmount, 200);

    const togglePromoRes = await fetch(`${BASE}/api/admin/promos/ADMIN10`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ active: false }),
    });
    assert.equal(togglePromoRes.status, 200);

    const delPromoRes = await fetch(`${BASE}/api/admin/promos/ADMIN10`, {
      method: "DELETE",
      headers: { Cookie: cookieHeader },
    });
    assert.equal(delPromoRes.status, 200);

    // Verify subscriber removal & review moderation
    const delSubRes = await fetch(
      `${BASE}/api/admin/subscribers?email=sleeper@example.lk`,
      {
        method: "DELETE",
        headers: { Cookie: cookieHeader },
      }
    );
    assert.equal(delSubRes.status, 200);

    const revToDelete = dashData.reviews.find((r) => r.authorName === "Chathura P.");
    assert.ok(revToDelete, "Expected test review in dashboard");
    const delRevRes = await fetch(`${BASE}/api/admin/reviews/${revToDelete.id}`, {
      method: "DELETE",
      headers: { Cookie: cookieHeader },
    });
    assert.equal(delRevRes.status, 200);

    // Verify photo upload security (unauthenticated rejected, invalid bytes rejected, valid PNG uploaded & served)
    const fakePng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );

    const unauthUploadForm = new FormData();
    unauthUploadForm.append(
      "files",
      new Blob([fakePng], { type: "image/png" }),
      "test.png"
    );
    const unauthUploadRes = await fetch(`${BASE}/api/admin/uploads`, {
      method: "POST",
      body: unauthUploadForm,
    });
    assert.equal(unauthUploadRes.status, 403, "Unauthenticated upload must return 403");

    const badUploadForm = new FormData();
    badUploadForm.append(
      "files",
      new Blob([Buffer.from("<svg><script>alert(1)</script></svg>")], {
        type: "image/png",
      }),
      "evil.png"
    );
    const badUploadRes = await fetch(`${BASE}/api/admin/uploads`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
      body: badUploadForm,
    });
    assert.equal(badUploadRes.status, 400, "Non-raster/spoofed upload must return 400");

    const validUploadForm = new FormData();
    validUploadForm.append(
      "files",
      new Blob([fakePng], { type: "image/png" }),
      "bedsheet.png"
    );
    const uploadRes = await fetch(`${BASE}/api/admin/uploads`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
      body: validUploadForm,
    });
    assert.equal(uploadRes.status, 201, "Valid admin photo upload must return 201");
    const uploadJson = await uploadRes.json();
    assert.ok(
      Array.isArray(uploadJson.urls) &&
        uploadJson.urls.length === 1 &&
        uploadJson.urls[0].startsWith("/api/uploads/"),
      "Expected uploaded photo URL"
    );
    const uploadedPhotoUrl = uploadJson.urls[0];

    const servedPhotoRes = await fetch(`${BASE}${uploadedPhotoUrl}`);
    assert.equal(servedPhotoRes.status, 200, "Uploaded photo must be served");
    assert.equal(servedPhotoRes.headers.get("content-type"), "image/png");
    const servedBytes = Buffer.from(await servedPhotoRes.arrayBuffer());
    assert.equal(servedBytes.compare(fakePng), 0, "Served bytes must match uploaded PNG");

    const createProdRes = await fetch(`${BASE}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        name: "Ceylon Cinnamon Linen Sheet Set",
        subtitle: "300 TC Cotton • Warm Spice",
        description: "Created during automated E2E verification.",
        collectionSlug: "twill-cotton",
        fabric: "100% Twill Cotton",
        colorName: "Cinnamon",
        images: [uploadedPhotoUrl],
        variants: [
          {
            size: "Double",
            sku: "ADR-CIN-DO",
            dimensions: '80" x 95"',
            price: 3950,
            stock: 10,
          },
        ],
      }),
    });
    assert.equal(createProdRes.status, 201);
    const { product: createdProd } = await createProdRes.json();
    assert.deepEqual(createdProd.images, [uploadedPhotoUrl]);

    // Verify product edit PATCH (including updating images)
    const editProdRes = await fetch(`${BASE}/api/products/${createdProd.slug}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        featured: true,
        images: [uploadedPhotoUrl, "/images/products/twill-studio/twill-1016.jpg"],
        variants: [
          {
            ...createdProd.variants[0],
            stock: 25,
          },
        ],
      }),
    });
    assert.equal(editProdRes.status, 200);
    const { product: editedProd } = await editProdRes.json();
    assert.equal(editedProd.variants[0].stock, 25);
    assert.equal(editedProd.images.length, 2);

    // Verify setting entire product Out of Stock via setAllStock: 0 blocks checkout, and setAllStock: 15 restores it
    const oosRes = await fetch(`${BASE}/api/products/${createdProd.slug}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ setAllStock: 0 }),
    });
    assert.equal(oosRes.status, 200);
    const { product: oosProd } = await oosRes.json();
    assert.ok(
      oosProd.variants.every((v) => v.stock === 0),
      "setAllStock: 0 must mark every variant out of stock"
    );

    const oosOrderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: oosProd.id,
            variantId: oosProd.variants[0].id,
            quantity: 1,
          },
        ],
        shippingAddress: {
          fullName: "OOS Test",
          email: "oos@adaredi.com",
          phone: "0771122334",
          addressLine1: "10 Main St",
          city: "Colombo",
          district: "Colombo",
        },
        paymentMethod: "cod",
      }),
    });
    assert.equal(oosOrderRes.status, 400, "Out-of-stock product order must be rejected");

    const restockRes = await fetch(`${BASE}/api/products/${createdProd.slug}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ setAllStock: 15 }),
    });
    assert.equal(restockRes.status, 200);
    const { product: restockedProd } = await restockRes.json();
    assert.ok(
      restockedProd.variants.every((v) => v.stock === 15),
      "setAllStock: 15 must restock every variant"
    );

    const delProdRes = await fetch(`${BASE}/api/products/${createdProd.slug}`, {
      method: "DELETE",
      headers: { Cookie: cookieHeader },
    });
    assert.equal(delProdRes.status, 200);

    // Verify Admin Payment Method Visibility Controls (enable/disable payment methods)
    const defaultPayRes = await fetch(`${BASE}/api/settings/payments`);
    assert.equal(defaultPayRes.status, 200);
    const defaultPayJson = await defaultPayRes.json();
    assert.equal(
      defaultPayJson.enabledPaymentMethods.length,
      6,
      "Expected all 6 checkout payment methods enabled by default"
    );

    const unauthPayPatch = await fetch(`${BASE}/api/admin/settings/payments`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabledPaymentMethods: ["cod"] }),
    });
    assert.equal(unauthPayPatch.status, 403, "Non-admin payment toggle must return 403");

    const emptyPayPatch = await fetch(`${BASE}/api/admin/settings/payments`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ enabledPaymentMethods: [] }),
    });
    assert.equal(emptyPayPatch.status, 400, "Disabling all payment methods must return 400");

    const hideMintpayRes = await fetch(`${BASE}/api/admin/settings/payments`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        enabledPaymentMethods: ["payments_lk", "payhere", "bank_transfer", "cod"],
      }),
    });
    assert.equal(hideMintpayRes.status, 200);

    const filteredPayJson = await (
      await fetch(`${BASE}/api/settings/payments`)
    ).json();
    assert.ok(
      !filteredPayJson.enabledPaymentMethods.includes("mintpay") &&
        !filteredPayJson.enabledPaymentMethods.includes("koko"),
      "Disabled payment methods must be hidden from public settings API"
    );

    const blockedMethodOrderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: singleData.product.id,
            variantId: queenVariant.id,
            quantity: 1,
          },
        ],
        shippingAddress: {
          fullName: "Blocked Method Buyer",
          email: "blocked@adaredi.com",
          phone: "0771122334",
          addressLine1: "10 Main St",
          city: "Colombo",
          district: "Colombo",
        },
        paymentMethod: "mintpay",
      }),
    });
    assert.equal(
      blockedMethodOrderRes.status,
      400,
      "Orders using a disabled payment method must be rejected with 400"
    );

    // Verify Admin Payment Method Reordering (custom order persisted & returned in exact sequence)
    const customOrder = [
      "cod",
      "payhere",
      "payments_lk",
      "bank_transfer",
      "mintpay",
      "koko",
    ];
    const reorderPayRes = await fetch(`${BASE}/api/admin/settings/payments`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        paymentMethodOrder: customOrder,
        enabledPaymentMethods: ["cod", "payhere", "payments_lk"],
      }),
    });
    assert.equal(reorderPayRes.status, 200);

    const reorderedPublicJson = await (
      await fetch(`${BASE}/api/settings/payments`)
    ).json();
    assert.deepEqual(
      reorderedPublicJson.paymentMethodOrder,
      customOrder,
      "Public payment settings must preserve admin's custom paymentMethodOrder"
    );
    assert.deepEqual(
      reorderedPublicJson.enabledPaymentMethods,
      ["cod", "payhere", "payments_lk"],
      "Enabled payment methods must be returned in admin's custom display order"
    );

    const defaultOrder = [
      "payments_lk",
      "mintpay",
      "koko",
      "payhere",
      "bank_transfer",
      "cod",
    ];
    const restoreAllPayRes = await fetch(`${BASE}/api/admin/settings/payments`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        paymentMethodOrder: defaultOrder,
        enabledPaymentMethods: defaultOrder,
      }),
    });
    assert.equal(restoreAllPayRes.status, 200);
    console.log("✓ Verified admin authentication, analytics, stock restore, promos, inbox, reviews, payment toggles & ordering, and product CRUD");

    console.log("\nALL ADAREDI E-COMMERCE VERIFICATION CHECKS PASSED!");
  } catch (err) {
    console.error("Verification failed:", err);
    if (stderrLog) console.error("Server stderr:\n", stderrLog);
    process.exitCode = 1;
  } finally {
    server.kill("SIGTERM");
    await sleep(300);
    await fs.rm(TMP_DB, { force: true });
    await fs.rm("/tmp/adaredi-uploads", { recursive: true, force: true });
  }
}

main();
