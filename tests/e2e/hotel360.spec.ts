import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  const response = await request.post("/api/demo/reset", { data: { confirmation: "RESET_DEMO" } });
  expect(response.ok()).toBeTruthy();
});

test("beş ana ekran açılır ve başlangıç KPI değerleri görünür", async ({ page }) => {
  await page.goto("/genel-bakis");
  await expect(page.getByRole("heading", { name: "Günaydın, Otel360" })).toBeVisible();
  await expect(page.getByText("35 / 48 oda")).toBeVisible();
  await expect(page.getByText("7 / 12 araç")).toBeVisible();

  for (const [label, path] of [["Adisyon & Stok", "/adisyon-stok"], ["Resepsiyon", "/resepsiyon"], ["Misafir Mobil", "/mobil"], ["Akıllı Otopark", "/otopark"]] as const) {
    await page.getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.locator("main h1")).toBeVisible();
  }
});

test("mobil check-in dijital anahtarı açar ve talep resepsiyonda tamamlanır", async ({ page }) => {
  await page.goto("/mobil");
  await page.getByRole("button", { name: /Mobil check-in yap/ }).click();
  await expect(page.getByRole("button", { name: /NFC ile kapıyı aç/ })).toBeVisible();
  await expect(page.getByText("Check-in tamamlandı", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: /NFC ile kapıyı aç/ }).click();
  await expect(page.getByText("Kapı açıldı", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Talebi resepsiyona gönder" }).click();
  await expect(page.getByText(/resepsiyona iletildi/)).toBeVisible();
  await page.getByRole("link", { name: "Resepsiyon" }).click();
  const requestRow = page.getByRole("row").filter({ hasText: "2 adet temiz havlu" });
  await expect(requestRow).toBeVisible();
  await requestRow.getByRole("button", { name: "İşleme al" }).click();
  await requestRow.getByRole("button", { name: "Tamamla" }).click();
  await expect(requestRow.getByText("Tamamlandı", { exact: true })).toBeVisible();
});

test("iki porsiyon köfte teslimi kesin reçete miktarlarını bir kez düşürür", async ({ page, request }) => {
  await page.goto("/adisyon-stok");
  await expect(page.getByLabel("Menü ürünü")).toHaveValue(/.+/);
  await page.getByRole("button", { name: "Siparişi mutfağa gönder" }).click();
  await expect(page.getByText(/ADS-2026-0001 oluşturuldu/)).toBeVisible();
  const orderRow = page.getByTestId("order-ADS-2026-0001");
  await orderRow.getByRole("button", { name: "Teslim et" }).click();
  await expect(orderRow.getByText("Dana Kıyma")).toBeVisible();
  await expect(orderRow.getByText("−360 g")).toBeVisible();
  await expect(orderRow.getByText("−60 g")).toBeVisible();
  await expect(orderRow.getByText("−30 g")).toBeVisible();
  await expect(orderRow.getByText("−10 g")).toBeVisible();
  await expect(orderRow.getByRole("button", { name: "Teslim edildi" })).toBeDisabled();

  const dashboard = await (await request.get("/api/dashboard")).json();
  const duplicate = await request.post(`/api/orders/${dashboard.orders[0].id}/deliver`);
  expect(duplicate.status()).toBe(409);
  expect((await duplicate.json()).error).toContain("stok tekrar düşülmedi");
  const refreshed = await (await request.get("/api/dashboard")).json();
  expect(refreshed.stockMovements).toHaveLength(4);
});

test("kamera simülasyonu araca yer atar ve çıkışta yeri serbest bırakır", async ({ page }) => {
  await page.goto("/otopark");
  const entry = page.getByRole("button", { name: "Simülasyonla giriş" });
  const exit = page.getByRole("button", { name: "Araç çıkışı" });
  await entry.click();
  await expect(page.getByText(/34 OTL 360 tanındı/)).toBeVisible();
  await expect(page.getByText("34 OTL 360").first()).toBeVisible();
  await expect(exit).toBeEnabled();
  await exit.click();
  await expect(page.getByText(/tekrar müsait/)).toBeVisible();
  await expect(entry).toBeEnabled();
});

test("Gemini görsel yükleme akışı servis yokken güvenli sunum yedeğine geçer", async ({ page }) => {
  await page.goto("/otopark");
  await expect(page.getByText("Örnek kamera karesi hazır")).toBeVisible();
  await page.getByRole("button", { name: "Gemini ile analiz et" }).click();
  await expect(page.getByText(/Gemini yedek modu/)).toBeVisible();
  await expect(page.getByText("34 OTL 360").first()).toBeVisible();
  await expect(page.getByText(/deterministik sunum verisi/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Araç çıkışı" })).toBeEnabled();
});

test("demo sıfırlama başlangıç verisini deterministik biçimde geri getirir", async ({ request }) => {
  const before = await (await request.get("/api/dashboard")).json();
  const orderResponse = await request.post("/api/orders", { data: { menuItemId: before.menuItems.find((item: { name: string }) => item.name === "Izgara Köfte").id, quantity: 2, locationLabel: "Oda 305" } });
  expect(orderResponse.status()).toBe(201);
  const reset = await request.post("/api/demo/reset", { data: { confirmation: "RESET_DEMO" } });
  expect(reset.ok()).toBeTruthy();
  const after = await (await request.get("/api/dashboard")).json();
  expect(after.orders).toHaveLength(0);
  expect(after.summary.occupiedRooms).toBe(35);
  expect(after.summary.parkingOccupied).toBe(7);
  expect(after.requests).toHaveLength(2);
});
