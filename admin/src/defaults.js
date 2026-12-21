/** First-run defaults: admin account, languages, the six screens, help/privacy pages. */
const { db } = require('./db');
const { hashPassword } = require('./helpers');

function ensureDefaults() {
  /* admin account */
  const users = db.prepare(`SELECT COUNT(*) n FROM admin_users`).get().n;
  if (users === 0) {
    const { salt, hash } = hashPassword(process.env.ADMIN_PASSWORD || 'admin123');
    db.prepare(`INSERT INTO admin_users (username, display_name, role, password_hash, password_salt) VALUES (?,?,?,?,?)`)
      .run('admin', 'Chief Zookeeper', 'admin', hash, salt);
    console.log('✔ Created default admin: username "admin", password "admin123" (change it under Access → Users!)');
  }

  /* languages */
  const langs = db.prepare(`SELECT COUNT(*) n FROM languages`).get().n;
  if (langs === 0) {
    const ins = db.prepare(`INSERT INTO languages (code, name, native_name, enabled, is_default, sort_order) VALUES (?,?,?,?,?,?)`);
    ins.run('en', 'English', 'English', 1, 1, 1);
    ins.run('de', 'German', 'Deutsch', 1, 0, 2);
    ins.run('es', 'Spanish', 'Español', 1, 0, 3);
    ins.run('fr', 'French', 'Français', 1, 0, 4);
  }

  /* the six app screens */
  const screens = db.prepare(`SELECT COUNT(*) n FROM screens`).get().n;
  if (screens === 0) {
    const ins = db.prepare(`INSERT INTO screens (screen_key, title, subtitle, enabled, layout, config, sort_order) VALUES (?,?,?,?,?,?,?)`);
    ins.run('home', 'Animal Names', 'Tap a friend to hear its name!', 1, 'vertical_list',
      JSON.stringify({ show_greeting: true, show_animal_of_the_day: true, cards_per_row: 1 }), 1);
    ins.run('discover', 'Discover', 'Meet someone new today!', 1, 'grid',
      JSON.stringify({ cards_per_row: 2, show_filters: true, allow_saved_filters: true }), 2);
    ins.run('categories', 'Animal Families', 'Pick a family to explore', 1, 'tiles',
      JSON.stringify({ cards_per_row: 2, show_counts: true }), 3);
    ins.run('detail', '', '', 1, 'gallery_top',
      JSON.stringify({ gallery_style: 'horizontal_snap', show_facts: true, show_habitat: true, show_region: true, show_diet: true, show_audio: true, show_like: true, show_bookmark: true, show_share: true, show_report: true }), 4);
    ins.run('collection', 'My Animals', 'Your liked and saved friends', 1, 'tabs',
      JSON.stringify({ tabs: ['likes', 'bookmarks'] }), 5);
    ins.run('more', 'More', 'Settings and grown-up stuff', 1, 'list',
      JSON.stringify({ show_language_picker: true, show_sound_settings: true, show_parents_area: true, show_help: true, show_privacy: true, show_notifications_toggle: true }), 6);
  }

  /* help & privacy pages */
  const pages = db.prepare(`SELECT COUNT(*) n FROM content_pages`).get().n;
  if (pages === 0) {
    const ins = db.prepare(`INSERT INTO content_pages (slug, title, body) VALUES (?,?,?)`);
    ins.run('help', 'Help & FAQ',
      'How to use Animal Names Generator:\n\n1. Browse families on the Categories screen.\n2. Tap an animal to see its photos and hear how to say its name.\n3. Press the paw button to hear the animal sound!\n\nParents: you can turn sounds, comments and sharing on or off in the More screen under "Grown-ups".');
    ins.run('privacy', 'Privacy Policy',
      'Animal Names Generator is designed for children and collects as little data as possible.\n\n• We store a random device ID only — no accounts, no names, no emails.\n• Likes and saved animals stay on the device.\n• Comments are off by default and, when enabled, are moderated by our team.\n• No advertising, no third-party trackers.\n\nContact: support@example.com');
  }
}

module.exports = { ensureDefaults };
