"""Build daily RSS feeds for Pinterest auto-publish (one feed per board/product).
Each run includes pins whose scheduled UTC date is <= today (from schedule_master.csv),
keeping only the last ~36 hours of pins per feed, so connecting a feed never dumps a backlog. Pinterest picks up new items when it polls the feed.
Usage: python3 build_feeds.py [YYYY-MM-DD]"""
import csv, sys, datetime, html, os
from email.utils import format_datetime

RAW = "https://raw.githubusercontent.com/abdullahIqbalbaloch/gentlehour-pins/main/"
START = datetime.datetime(2026, 11, 29)  # earlier pins were already scheduled via bulk upload
FEEDS = {
    "bingo": "Christmas Bingo for Seniors",
    "christmas": "Christmas Activities for Seniors",
    "winter": "Winter Activities for Seniors",
    "retro": "1950s & 60s Reminiscence Activities",
    "travel": "Armchair Travel Activities",
    "valentine": "Valentine's Activities for Seniors",
}
today = datetime.datetime.strptime(sys.argv[1], "%Y-%m-%d") if len(sys.argv) > 1 else datetime.datetime.utcnow()
end_of_day = datetime.datetime(today.year, today.month, today.day, 23, 59)
rows = list(csv.DictReader(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "schedule_master.csv"), encoding="utf-8")))
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), "feeds"), exist_ok=True)
counts = {}
for prod, title in FEEDS.items():
    items = []
    for r in rows:
        t = datetime.datetime.strptime(r["Publish (UTC)"], "%Y-%m-%d %H:%M")
        if (r["Product"] == prod or (prod == "winter" and r["Product"] == "boredom")) and START <= t <= end_of_day and t >= end_of_day - datetime.timedelta(hours=36):
            items.append((t, r))
    items = sorted(items, key=lambda x: x[0], reverse=True)[:60]
    counts[prod] = len(items)
    if not items:
        continue  # never replace a feed with an empty one
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">', "<channel>",
           f"<title>{html.escape(title)} - Gentle Hour Prints</title>",
           "<link>https://abdullahiqbalbaloch.github.io/</link>",
           f"<description>{html.escape(title)}: large print printable activities for seniors.</description>"]
    for t, r in items:
        img = RAW + r["File"]
        out += ["<item>",
                f"<title>{html.escape(r['Title'])}</title>",
                f"<link>https://abdullahiqbalbaloch.github.io/{r['Product']}/?p={r['File'][:-4]}</link>",
                f"<guid isPermaLink=\"false\">{r['File']}</guid>",
                f"<pubDate>{format_datetime(t.replace(tzinfo=datetime.timezone.utc))}</pubDate>",
                f"<description>{html.escape(r['Alt text'])}</description>",
                f"<enclosure url=\"{img}\" type=\"image/jpeg\" length=\"0\"/>",
                f"<media:content url=\"{img}\" medium=\"image\" type=\"image/jpeg\"/>",
                "</item>"]
    out += ["</channel>", "</rss>"]
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "feeds", f"{prod}.xml"), "w", encoding="utf-8").write("\n".join(out))
print(today.date(), counts)
