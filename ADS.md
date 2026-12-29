# Connect Trailcut to Google AdSense
This copy already contains your publisher ID, verification tag and ads.txt. Skip the first configuration command. Paid requests are off.

Use a direct AdSense publisher account. The integration targets https://trailcut.yourkamani.app only. The local server and preview domains keep house promotions. Do not enable the older Ad Manager configuration alongside AdSense. Leave Auto ads off to keep the editor and download dialog free of automatic placements.

## Verify ownership first

1. Add your site in https://adsense.google.com/ and get your publisher ID. Run this in the project directory, replacing the Xs with the 16 digits.
   
       npm run ads -- ca-pub-XXXXXXXXXXXXXXXX

2. Deploy the changes. The command sets a verification meta tag in dist/index.html and creates dist/ads.txt for a direct account. If Google verifies yourkamani.app, install its verification tag on that root site as well. Merge the generated line into the root domain's existing ads.txt without deleting other entries. Deploying this subdomain alone does not change the root domain.
3. Complete site review. Create a responsive display unit. Copy the numeric data-ad-slot value. Configure applicable consent requirements and privacy disclosures before activation. The optional banner prompt is an extra choice, not a certified consent management platform. Set up a Google-certified CMP where required and verify consent behavior before launch.

## Activate after approval

Replace both placeholders with your real values and redeploy the resulting files.

    npm run ads -- ca-pub-XXXXXXXXXXXXXXXX SLOT_ID --live

The top banner can request one ad after opt-in. The other placements and five-second download video remain local. Never click your own ads. To disable paid requests, rerun the verification command without the slot and flag, then redeploy.

Google help for [site verification](https://support.google.com/adsense/answer/12169212), [ads.txt](https://support.google.com/adsense/answer/7679060) and [consent requirements](https://support.google.com/adsense/answer/13554116).
