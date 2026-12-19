import { expect, test } from "@playwright/test";

test("completing offers a short undo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "＋ 활동 추가", exact: true }).click();
  await page.getByLabel("활동 이름 (직접 추가 가능)").fill("물 마시기");
  await page.getByRole("button", { name: "루틴 저장", exact: true }).click();
  await page.getByRole("button", { name: "완료", exact: true }).click();
  await expect(page.getByText("완료했어요!")).toBeVisible();
  const undo = page.getByRole("button", { name: "완료 취소" });
  await undo.last().click();
  await expect(page.getByText("완료했어요!")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "완료", exact: true }),
  ).toBeVisible();
});

test("settings exports a backup file and links the privacy policy", async ({
  page,
}) => {
  await page.goto("/settings");
  await expect(page.getByText("백업", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "백업 파일 내보내기" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(
    /^finish-coach-backup-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const backup = JSON.parse(
    await (
      await file.createReadStream()
    )
      .toArray()
      .then((c) => Buffer.concat(c).toString("utf8")),
  );
  expect(backup).toMatchObject({ app: "finish-coach", format: 1 });

  await page.getByRole("button", { name: "개인정보처리방침" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(
    page.getByRole("heading", { name: "개인정보처리방침" }),
  ).toBeVisible();
  await expect(page.getByText("3. 처리 위탁과 국외 이전")).toBeVisible();
});
