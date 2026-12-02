# Morning Signal

I coded a website that acts like my own personal news website. About once an hour it reads around 20 news sources (TechCrunch, The Verge, the New York Times, CNBC, BBC, Wired, Hacker News, and Google News searches that cover Reuters, Bloomberg, CNN, WSJ and more), asks Claude to pick and rank the 18–25 most important AI, tech, startup and VC stories, and shows them as a clean list. Try to deploy it on your own and click any headline to open the original article.

## Put it online (about 15 minutes, no coding)

### 1. Get your Anthropic API key
1. Go to **console.anthropic.com** and create an account.
2. Open **Billing** and add $5 of credits. With the default model this lasts many months.
3. Open **API Keys**, click **Create Key**, name it "morning-signal", and copy the key (it starts with `sk-ant-`). Keep it somewhere safe; you'll paste it in step 3.

### 2. Put the code on GitHub
1. Go to **github.com** and create a free account.
2. Click the **+** in the top-right corner, then **New repository**.
3. Name it `morning-signal`, choose **Private**, and click **Create repository**.
4. On the next page, click the link **uploading an existing file**.
5. Unzip `morning-signal-site.zip` on your computer. Open the unzipped folder, select **everything inside it** (the `app` and `lib` folders and all the files), and drag it onto the GitHub page.
6. Wait for the upload to finish, then click **Commit changes**.

### 3. Launch it on Vercel
1. Go to **vercel.com** and click **Sign Up**, then **Continue with GitHub**. Choose the free Hobby plan.
2. Click **Add New…**, then **Project**, and click **Import** next to `morning-signal`. If you don't see it, click **Adjust GitHub App Permissions** and give Vercel access to that repository.
3. Open **Environment Variables** and add:
   - Name `ANTHROPIC_API_KEY`, value: the key from step 1.
   - *(Optional)* Name `SITE_PASSWORD`, value: any password, if you want the site private. Your browser will ask for it; type anything as the username.
4. Click **Deploy**. After a minute or two you'll get your address, something like `morning-signal-yourname.vercel.app`.


## Good to know

- I coded it so that the site refreshes when someone visits and the saved copy is more than an hour old. Visitors can always see the saved copy instantly while a fresh one is prepared.
- Twitter/X and LinkedIn aren't read directly, because both block automated access. Major posts from founders and investors still show up once news outlets report on them.
- Google News headlines open through a short Google redirect before landing on the article.
- If the API key is missing or Claude is unavailable, the site still works: it shows headlines sorted by how many outlets covered them, with a short notice at the top.
