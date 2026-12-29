"""Read-only browser check against a deployed SwapStay catalog, without fixtures."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv('SWAPSTAY_BASE_URL', 'https://rent-share-preview2.pages.dev/')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROME'))
    tab = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    tab.goto(url, wait_until='domcontentloaded')
    tab.locator('#bottom [data-page=explore]').click()
    tab.wait_for_selector('.ss-place')
    city = tab.locator('.ss-place b').first.inner_text()
    tab.locator('#exploresearch').fill(city)
    tab.wait_for_selector('.ss-destinations', state='detached')
    tab.locator('.resort-card').first.wait_for(state='visible')
    assert tab.locator('.explore-locked').is_visible()
    tab.locator('.resort-card .resort-open').first.click()
    tab.wait_for_selector('.resort-detail-card')
    browser.close()
print('Guest search and resort details OK')
