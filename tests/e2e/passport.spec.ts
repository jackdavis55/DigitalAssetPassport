import { expect, test, type Page } from "@playwright/test";
async function signIn(page:Page,user:string){
  await page.goto("/login");
  await page.getByLabel("Email").fill(user+"@modulepass.test");
  await page.getByLabel("Password").fill("NorthGare2032!");
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page).toHaveURL(/dashboard/);
}
test("renders FOAK dashboard, passport cover, gallery, and protected QR",async({page,browser})=>{
  await signIn(page,"admin");
  await expect(page.getByText("80/102",{exact:true})).toBeVisible();
  await page.getByRole("link",{name:/NG-RPV-001 Reactor pressure vessel/i}).click();
  await expect(page.getByRole("heading",{name:"Asset identity"})).toBeVisible();
  const passportUrl=page.url();
  await page.getByRole("link",{name:/Open gallery/}).click();
  await expect(page.getByLabel("Compare with")).toBeVisible();
  await page.getByLabel("Compare with").selectOption({label:"Receipt record illustration"});
  await expect(page.getByRole("heading",{name:"Receipt record illustration"})).toBeVisible();
  await page.getByRole("link",{name:"QR label"}).click();
  await expect(page.getByRole("img",{name:"QR for NG-RPV-001"})).toBeVisible();
  const anonymous=await browser.newPage();
  await anonymous.goto(passportUrl);
  await expect(anonymous).toHaveURL(/\/login\?next=/);
});
test("supplier scope blocks other passports and file URLs",async({page,browser})=>{
  const reviewer=await browser.newPage();
  await signIn(reviewer,"reviewer");
  await reviewer.goto("/passports?q=NG-P001");
  await reviewer.getByRole("link",{name:/NG-P001.*Steam generator/i}).click();
  await expect(reviewer.getByRole("heading",{name:"Asset identity"})).toBeVisible();
  const url=reviewer.url();
  const fileUrl=await reviewer.getByRole("img",{name:/Synthetic industrial silhouette for NG-P001/}).evaluate(element=>(element as HTMLElement).style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1]);
  expect(fileUrl).toBeTruthy();
  await signIn(page,"supplier");
  await page.goto(url);
  await expect(page.getByRole("heading",{name:"Passport unavailable"})).toBeVisible();
  expect((await page.request.get(fileUrl!)).status()).toBe(404);
});
test("serves generated covers through authenticated asset delivery",async({page})=>{
  await signIn(page,"admin");
  for(const code of ["NG-RPV-001","NG-P003","NG-P006"]){
    await page.goto("/passports?q="+code);
    await expect(page.getByText("AI-generated illustration",{exact:true})).toBeVisible();
    const card=page.getByRole("link").filter({has:page.getByText(code,{exact:true})});
    await card.click();
    await expect(page.getByText("AI-generated illustration · Demonstration data",{exact:true})).toBeVisible();
    const image=page.locator(".cover-hero .asset-image");
    const imageUrl=await image.evaluate(element=>(element as HTMLElement).style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1]);
    expect(imageUrl).toBeTruthy();
    const response=await page.request.get(imageUrl!);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()["content-type"]).toBe("image/webp");
  }
});
test("exports a PDF and selects the earlier recorded revision at a historical cutoff",async({page})=>{
  await signIn(page,"admin");
  await page.getByRole("link",{name:/NG-RPV-001 Reactor pressure vessel/i}).click();
  await expect(page.getByRole("heading",{name:"Asset identity"})).toBeVisible();
  const assetId=new URL(page.url()).pathname.split("/").pop();
  const pdf=await page.request.get("/api/passports/"+assetId+"/export?format=identity");
  expect(pdf.ok()).toBeTruthy();
  expect((await pdf.body()).subarray(0,5).toString()).toBe("%PDF-");
  const historic=await page.request.get("/api/passports/"+assetId+"/export?format=timeline-csv&asOf=2032-01-20");
  const current=await page.request.get("/api/passports/"+assetId+"/export?format=timeline-csv");
  const receipt=(value:string)=>value.split("\r\n").find(row=>row.includes("NG-RCPT-001"));
  const earlierRow=receipt(await historic.text());
  const currentRow=receipt(await current.text());
  expect(earlierRow).toContain("2032-01-16T");
  expect(currentRow).toContain("2032-02-02T");
  expect(earlierRow).not.toEqual(currentRow);
});

test("public landing explains the workflow and links to sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "An evidence history for every asset" })).toBeVisible();
  await page.getByRole("link", { name: "See how it works" }).click();
  await expect(page).toHaveURL(/#process$/);
  await expect(page.getByRole("heading", { name: "Prepare the handover pack" })).toBeVisible();
  await page.getByRole("link", { name: "Sign in to the demo" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to the workspace" })).toBeVisible();
});

test("landing theme is saved and shared with the workspace", async ({ page }) => {
  await page.goto("/");
  const root = page.locator("html");
  const toggle = page.getByRole("button", { name: "Toggle light and dark theme" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await toggle.click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "light");
  await signIn(page, "admin");
  await expect(root).toHaveAttribute("data-theme", "light");
  await toggle.click();
  await expect(root).toHaveAttribute("data-theme", "dark");
});
