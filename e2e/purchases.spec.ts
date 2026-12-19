import { expect, test } from "@playwright/test";
test("store builds hide the in-app purchase test card", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/settings");
  await expect(page.getByText("백업", { exact: true })).toBeVisible();
  await expect(page.getByText("인앱 결제 테스트")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "구매 복원", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: /테스트 구매/ })).toHaveCount(
    0,
  );
  expect(errors).toEqual([]);
});
