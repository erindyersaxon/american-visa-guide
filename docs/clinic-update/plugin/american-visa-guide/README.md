# American Visa Guide plugin

Check your US family visa case at US Embassy London against two things:

1. **Official policy**: the USCIS Policy Manual, the Foreign Affairs Manual (9 FAM), the Immigration and Nationality Act, and federal regulations.
2. **Community experience**: what The Guide at [americanvisaguide.com](https://www.americanvisaguide.com) publishes for your stage, including live timelines built from members' reported dates.

The plugin reads only public pages and does not store or submit your case details. Your conversation is still handled by Claude in the usual way.

## Skills

| Skill | Use it when |
|---|---|
| case-check | You want to know where your case stands, whether your timeline is typical, or whether something in your case meets the rules. Describe your situation in your own words. |
| naturalization | You have your green card and want to know when you can apply for US citizenship (Form N-400). |

## Requirements

- Web access, so the plugin can read The Guide and the official sources at the time you ask.
- Some official sites, travel.state.gov in particular, often block automated reading. When that happens the plugin marks the point "Unverified" and gives you the official page to check yourself.

## Install

1. Download `american-visa-guide.zip`. Do not unzip it.
2. In Claude (claude.ai or the desktop app), go to **Customize > Plugins**, choose **Add**, then **Upload plugin**, and pick the zip.
3. Claude warns you to install only plugins you trust. This one is not reviewed by Anthropic.
4. Ask about your case, for example: "I was documentarily qualified on 2 September 2026 for a spouse visa at London. How long until my interview letter?"

## Good to know

- The Guide's community data covers US Embassy London only.
- Discord communities about UK to US visas are run independently and are not connected to The Guide.
- Community experience is shown as what members reported, never as a rule.

## Not legal advice

This plugin is a peer resource, not legal advice, and it cannot predict the outcome of your case. For anything The Guide does not cover, speak to a US immigration attorney.
