import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'browser-tests',use:{baseURL:'http://127.0.0.1:4182',channel:process.env.CHROME_CHANNEL||undefined,viewport:{width:1366,height:900}},webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4182 --strictPort',url:'http://127.0.0.1:4182',reuseExistingServer:false}});
