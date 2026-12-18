/* All on-screen words for CashFolio (English, British spelling).
   To add a language: copy lang/fr.js, fill in the words, and add it to index.html and app.js. */
window.STR_EN = {
  // navigation and general
  books: 'Books', reports: 'Reports', settings: 'Settings', back: 'Back', book: 'Book',
  book_options: 'Book options', open: 'Open', close: 'Close', save: 'Save', saved: 'Saved',
  cancel: 'Cancel', delete: 'Delete', edit: 'Edit', remove: 'Remove', done: 'Done', ok: 'OK',
  show: 'Show', hide: 'Hide', next: 'Next', skip: 'Skip', get_started: 'Get started',
  optional: 'Optional', none: 'None', change: 'Change', turn_off: 'Turn off', undo: 'Undo',
  sure: 'Are you sure?', reload: 'Reload', search: 'Search', search_ph: 'Search by remark, category or amount',
  st_device: 'On this device', st_offline: 'Offline · on this device',
  storage_fail: 'This browser is not saving data. Avoid private or incognito mode.',

  // home
  this_month_all: 'This month, all books', money_in: 'Money in', money_out: 'Money out',
  in_short: 'in', out_short: 'out', add_book: 'Add new book',
  no_books: 'No books yet. A book can track collections, spending, income and expenses, or a full cashbook.',
  try_sample: 'Try a sample book', updated: 'Updated {t}',
  show_archived: 'Show archived books ({n})', hide_archived: 'Hide archived books ({n})',
  rem_alert: '{n} vehicle reminder(s) need attention:',
  backup_nudge: 'Your records are only on this phone. Back up now so you never lose them.',
  backup_nudge_old: 'Last backup was {d}. Back up again to stay safe.',
  install_hint: 'Install CashFolio on your phone for quick access and offline use.', install: 'Install',
  installed: 'CashFolio installed',
  ago_never: 'never', ago_now: 'just now', ago_min: '{n} min ago', ago_hr: '{n} hours ago', ago_yest: 'yesterday', ago_on: 'on {d}',

  // modes
  mode_in: 'Cash in only', mode_in_ex: 'Offerings, dues, contributions, sales',
  mode_out: 'Cash out only', mode_out_ex: 'Personal spending, a project budget, a car',
  mode_ie: 'Income and expenses', mode_ie_ex: 'A business, a household budget, a freelancer',
  mode_mixed: 'Mixed cashbook', mode_mixed_ex: 'Treasurer, petty cash, upkeep money, with a running balance',
  cash_in: 'Cash in', cash_out: 'Cash out', income: 'Income', expense: 'Expense', expenses: 'Expenses',
  in_word: 'money in', out_word: 'money out',
  total_collected: 'Total collected', total_spent: 'Total spent', profit_loss: 'Profit or loss',
  net_balance: 'Net balance', total_in: 'Total in (+)', total_out: 'Total out (−)',
  this_month: 'This month', left_month: 'Left this month', entries: 'Entries', filtered: '(filtered)',
  profit: 'profit', net: 'net', net_for_period: 'Net for the period', average: 'Average entry',

  // book form
  new_book: 'New book', book_settings: 'Book settings', book_name: 'Book name',
  book_name_ph: 'e.g. My Upkeep, Giving, Shop', currency: 'Currency', template: 'Start from a template',
  use_for: 'What will you use this book for?', create_book: 'Create book',
  veh_tracking: 'Vehicle tracking', veh_tracking_note: 'Adds vehicles, odometer, fuel, service reminders and cost per km. Off by default.',
  monthly_budget: 'Monthly budget', cats_for: 'Categories for {x} (one per line)',
  archive: 'Archive', unarchive: 'Unarchive', archived: 'Book archived', unarchived: 'Book restored',
  delete_book: 'Delete book', delete_book_q: 'Delete "{b}" and its {n} records? This cannot be undone.',
  book_deleted: 'Book deleted', err_name: 'Please enter a name.',

  // entries
  entry_type: 'Type', all_types: 'In and out', category: 'Category', all_cats: 'All categories',
  pay_mode: 'Payment mode', all_modes: 'All modes', vehicle: 'Vehicle', all_vehicles: 'All vehicles',
  date_range: 'Date range', from: 'From', to: 'To',
  per_all: 'All time', per_month: 'This month', per_last: 'Last month', per_3m: 'Last 3 months', per_year: 'This year', per_custom: 'Custom dates',
  showing: 'Showing {n} of {t} entries', no_entries: 'No entries yet. Tap the button below to add your first one.',
  no_match: 'No entries match these filters.', no_remark: 'No remark', balance: 'Balance',
  hidden_n: '{n} entries of another type are hidden.', hidden_shown: 'Showing {n} entries of another type.',
  show_more: 'Show more', export_csv: 'Export CSV', clear_filters: 'Clear filters',
  edit_entry: 'Edit entry', amount: 'Amount', date: 'Date', time: 'Time', remark: 'Remark',
  remark_ph_in: 'e.g. Sunday offering', remark_ph_out: 'e.g. Car wash and haircut',
  cat_ph: 'Pick below or type your own', fuel_qty: 'Fuel quantity', for_economy: 'For fuel economy',
  is_service: 'This was a service', err_amount: 'Enter an amount greater than zero.',
  entry_saved: 'Entry saved', entry_updated: 'Entry updated', entry_deleted: 'Entry deleted', uncat: 'Uncategorised',

  // vehicles
  vehicles_rem: 'Vehicles and reminders', no_vehicles: 'Add your car, bus or motorcycle to track fuel, servicing and costs.',
  no_plate: 'No plate number', last_service: 'last serviced {d}', update_odo: 'Update odometer', log_fuel: 'Log fuel',
  add_vehicle: 'Add vehicle', edit_vehicle: 'Edit vehicle', add_reminder: 'Add reminder', service_rems: 'Service reminders',
  no_rems: 'No reminders yet. Add oil changes, insurance and licence renewals so nothing slips.',
  odometer: 'Odometer', fuel_economy: 'Fuel economy', cost_per: 'Cost per {u}', profit_vehicle: 'Profit',
  vehicle_name: 'Vehicle name', vehicle_name_ph: 'e.g. Toyota Corolla 2012', plate: 'Plate number', odo_now: 'Current odometer',
  remove_vehicle_q: 'Remove {v}? Its entries stay in the book; its {n} reminders are deleted.',
  odo_last: '{v} last read {n}.', new_reading: 'New reading', err_reading: 'Enter the reading.', err_lower: 'That is lower than the last reading.',
  odo_updated: 'Odometer updated',
  new_reminder: 'New reminder', edit_reminder: 'Edit reminder', what_due: 'What is due', cost_cat: 'Cost category',
  due_date: 'Due date', due_at: 'Due at', repeat_dist: 'Repeat every', repeat_months: 'Repeat every (months)',
  err_what: 'Say what is due.', err_due: 'Set a due date, a due reading, or both.',
  days_over: '{n} day(s) overdue', due_today: 'due today', due_on: 'due {d} ({n} days)',
  dist_over: '{n} overdue', dist_left: 'at {at} ({n} left)',
  rem_next: 'Done. Next one scheduled.', rem_done: 'Done.', log_cost: 'Record the cost', rem_deleted: 'Reminder deleted',

  // reports
  reports_empty: 'Reports appear once you have a book with entries.', reports_empty_book: 'This book has no entries yet.',
  biggest_cost: '{c} is the biggest cost', no_spending: 'No spending in this period',
  out_by_cat: '{x} by category', in_by_cat: '{x} by category', nothing_yet: 'Nothing yet.',
  six_months: 'Last six months', six_legend: 'Green bar is money in, red is money out',
  collected_x: 'Collected {x}', spent_x: 'Spent {x}', in_out_net: 'In {i} · out {o} · {l} {n}',
  by_pay_mode: 'By payment mode',

  // settings
  s_general: 'General', language: 'Language', incomplete: 'incomplete', default_currency: 'Default currency',
  default_currency_note: 'Used for new books. Each book can have its own.', date_format: 'Date format',
  theme: 'Appearance', theme_system: 'Match phone', theme_light: 'Light', theme_dark: 'Dark',
  s_units: 'Units', distance: 'Distance', u_km: 'Kilometres', u_mi: 'Miles', fuel_unit: 'Fuel',
  u_L: 'Litres', u_galUS: 'Gallons (US)', u_galUK: 'Gallons (UK)',
  pay_modes_h: 'Payment modes', pay_modes_note: 'One per line. The first one is the default.',
  s_security: 'Security', pin_lock: 'PIN lock', pin_on: 'On. The app locks when opened and after a minute away.', pin_off: 'Off',
  set_pin: 'Set PIN', change_pin: 'Change PIN', turn_off_pin: 'Turn off PIN', current_pin: 'Current PIN',
  new_pin: 'New PIN (4 to 8 digits)', confirm_pin: 'Type the new PIN again',
  pin_warn: 'If you forget your PIN, the only way back in is to erase the app’s data. Keep a backup.',
  wrong_pin: 'Wrong PIN.', err_pin_len: 'Use 4 to 8 digits.', err_pin_match: 'The two PINs do not match.',
  pin_saved: 'PIN saved', pin_removed: 'PIN turned off',
  enter_pin: 'Enter your PIN', pin: 'PIN', unlock: 'Unlock', forgot_pin: 'Forgot PIN?',
  forgot_text: 'Without the PIN, the only option is to erase all data on this phone. You can then restore from a backup file.',
  s_data: 'Your data', backup: 'Backup', backup_now: 'Back up now', last_backup: 'Last backup {d}', never_backed: 'Never backed up',
  backup_done: 'Backup file saved. Keep it in Google Drive, email or WhatsApp to yourself.',
  restore: 'Restore from a backup', restore_note: 'Adds records from a backup file. Nothing is deleted.', choose_file: 'Choose file',
  restore_done: 'Restored {n} records', restore_none: 'Nothing new in that backup', restore_bad: 'That file is not a CashFolio backup',
  storage: 'Storage', storage_safe: 'Protected: the phone will not clear it to save space.', storage_not: 'Not yet protected. Install the app and add an entry.',
  erase_all: 'Erase all data', erase_note: 'Deletes every book and entry on this phone.', erase: 'Erase',
  erase_text: 'This deletes every book, entry, vehicle and setting on this phone. Back up first if you may need them.',
  erase_word: 'ERASE', type_word: 'Type {w} to confirm',
  s_app: 'App', install_manual: 'To install: open the browser menu and choose Install app or Add to Home screen.',
  plan: 'Plan', plan_premium: 'Premium', plan_testing: 'Testing: all features open, no limits',
  plan_free_limits: 'Free: {b} books, {v} vehicle, {r} reminders', intro: 'Show the introduction again',
  privacy: 'Privacy', privacy_text: 'Your records stay on this phone. Nothing is sent anywhere.',
  update_ready: 'A new version is ready.',

  // ---- Phase 2: cloud, sharing, approvals ----
  st_cloud_off: 'Offline · will sync later', st_syncing: 'Syncing…', st_synced: 'Synced', sync: 'Sync', sync_ok: 'Everything is up to date',
  phase2: 'Phase 2', s_account: 'Account and sync',
  cloud_not_set: 'Cloud sync is not set up yet. The app works fully on this phone. See the Phase 2 guide to switch on sign-in, sync and sharing.',
  cloud_loading: 'Connecting…', cloud_failed: 'Could not start cloud sync. Check the settings in firebase-config.js.',
  signin_why: 'Sign in to keep books safe in the cloud, use them on more than one phone, and share them with others. Phone-only books stay as they are.',
  sign_in: 'Sign in', signin_google: 'Sign in with Google', signin_email: 'Sign in with email', create_account: 'Create account',
  your_name: 'Your name', email: 'Email', password: 'Password (at least 6 characters)', have_account: 'I already have an account',
  no_account: 'New here? Create an account', forgot_password: 'Forgot password?', reset_sent: 'Password reset email sent. Check your inbox.',
  please_wait: 'Please wait…', signed_in: 'Signed in', sign_out: 'Sign out',
  sign_out_q: 'Sign out on this phone? Cloud books disappear from this phone until you sign in again; they stay safe in the cloud. Phone-only books are not affected.',
  privacy_cloud: 'Phone-only books stay on this phone. Cloud books are stored in your Firebase project and only their members can see them.',
  in_cloud: 'In the cloud', shared_owner: 'Shared by you', role_owner: 'Owner', role_editor: 'Shared · Editor', role_viewer: 'Shared · Viewer',
  role_owner_s: 'Owner', role_editor_s: 'Editor', role_viewer_s: 'Viewer', role: 'Role', member: 'Member', you: 'you', members: 'Members', members_share: 'Members and sharing',
  roles_explain: 'Owner: everything, including settings, members and approvals. Editor: adds entries and edits their own. Viewer: can only look.',
  keep_cloud: 'Keep in the cloud', keep_cloud_note: 'Syncs across phones and can be shared. Switch off to keep it on this phone only.',
  move_cloud: 'Move to the cloud (sync and share)', signin_to_share: 'Sign in to sync and share', move_all: 'Move phone-only books to the cloud',
  move_all_note: '{n} book(s) are only on this phone.', move: 'Move', moving: 'Moving "{b}" to the cloud…', moved: '{n} book(s) moved to the cloud',
  need_online: 'You need internet for this. Try again when you are online.', deleting: 'Deleting…',
  delete_shared_q: 'Delete "{b}" and its {n} records for everyone it is shared with? This cannot be undone.',
  leave_book: 'Leave this book', leave_q: 'Leave "{b}"? It disappears from your phone. The owner can invite you again.', left_book: 'You left the book',
  activity: 'Activity log', loading: 'Loading…', no_activity: 'No activity yet.',
  invite_editor: 'Invite an editor', invite_viewer: 'Invite a viewer', invite_ready: 'Invite link ready',
  invite_explain: 'Send this link to the person. They open it, sign in, and join as {r}.',
  invite_msg: 'Join my book "{b}" on CashFolio as {r}: {l}', copy_link: 'Copy link', share: 'Share', copied: 'Link copied',
  invite_expiry: 'The link works for 7 days. Anyone with it can join, so send it only to the right person.',
  remove_member_q: 'Remove {n} from this book?', member_removed: 'Member removed',
  join_title: 'Join a shared book', join_signin: 'Sign in first, then the book will be added to your phone.', later: 'Later', join: 'Join',
  join_q: '{n} invited you to "{b}" as {r}.', join_bad: 'That invite link is not valid.', join_expired: 'That invite link has expired. Ask for a new one.',
  joined: 'You joined "{b}"',
  approval_rule: 'Approval for large expenses', approval_note: 'Expenses from members at or above this amount need a receipt photo and your approval before they count.',
  approval_from: 'Needs approval from',
  needs_approval: 'At {x} or more, this needs a receipt photo and the owner’s approval before it counts.',
  receipt: 'Receipt', receipt_photo: 'Receipt photo', required: 'required', add_photo: 'Add photo', change_photo: 'Change photo', view: 'View larger',
  err_photo: 'Could not use that photo. Try another one.', err_receipt: 'Add a receipt photo for this amount.',
  st_pending: 'Waiting for approval', st_approved: 'Approved', st_rejected: 'Rejected', status: 'Status', added_by: 'Added by', by_x: 'by {n}',
  pending_alert: '{n} expense(s) waiting for your approval', pending_owner: '{n} expense(s) waiting for your approval.',
  pending_mine: '{n} of your expenses are waiting for approval.', review: 'Review', show_all: 'Show all',
  review_note: '{n} sent this for approval. Check the details and receipt, then approve or reject.', approve: 'Approve', reject: 'Reject',
  rejected_note: 'This expense was rejected and does not count in the totals.', approved_t: 'Approved', rejected_t: 'Rejected',
  sent_approval: 'Sent for approval', view_only: 'You can view this book but not change it.', not_yours: 'Only the person who added this, or the owner, can change it.',
  limit_sync: 'Cloud sync and sharing are part of Premium, coming soon.',
  err_cancelled: 'Sign-in cancelled.', err_login: 'Wrong email or password.', err_email_used: 'An account with this email already exists. Sign in instead.',
  err_weak: 'Use a password of at least 6 characters.', err_email: 'Enter a valid email address.',
  err_domain: 'This web address is not allowed to sign in yet. Add it under Firebase Authentication > Settings > Authorised domains.',
  err_network: 'No connection. Try again when online.', err_denied: 'Not allowed. You may not have permission for this book.',
  err_many: 'Too many attempts. Wait a few minutes and try again.', err_generic: 'Something went wrong.',
  log_created: 'Created the book', log_moved: 'Moved the book to the cloud', log_settings: 'Changed book settings',
  log_added: 'Added {x}', log_edited: 'Edited {x}', log_deleted: 'Deleted {x}', log_approved: 'Approved {x}', log_rejected: 'Rejected {x}',
  log_joined: 'Joined as {r}', log_left: 'Left the book', log_role: 'Changed {n} to {r}', log_removed: 'Removed {n}',
  log_vehicle: 'Saved vehicle {v}', log_vehicle_removed: 'Removed vehicle {v}', log_odo: 'Updated {v} odometer to {n}',
  log_rem: 'Saved reminder: {x}', log_rem_done: 'Marked done: {x}', log_rem_deleted: 'Deleted reminder: {x}',

  // limits
  limit_title: 'Free plan limit', limit_books: 'The free plan allows {n} books.', limit_vehicles: 'The free plan allows {n} vehicle.',
  limit_reminders: 'The free plan allows {n} reminders.', limit_premium: 'Premium, coming soon, removes these limits.',

  // intro slides: [title, text]
  intro_slides: [
    ['Welcome to CashFolio', 'Keep track of money in, money out, income and expenses, in as many books as you need.'],
    ['Each book works your way', 'Choose cash in only, cash out only, income and expenses, or a full cashbook with a running balance. Switch on vehicle tracking when you need it.'],
    ['Works with no internet', 'Everything is saved on this phone. Back up from Settings now and then so you never lose your records.']
  ],

  // default payment modes (first is the default)
  pay_modes: ['Cash', 'Bank transfer', 'POS', 'Card', 'Mobile money', 'Cheque'],

  // templates
  tpl: {
    personal: { name: 'Personal', mode: 'mixed', in: ['Salary', 'Business', 'Gift', 'Refund', 'Other'], out: ['Food', 'Transport', 'Bills', 'Rent', 'Giving', 'Family', 'Health', 'Education', 'Shopping', 'Airtime and data', 'Other'] },
    household: { name: 'Household', mode: 'ie', in: ['Salary', 'Business', 'Allowance', 'Gift', 'Other'], out: ['Food and groceries', 'Rent', 'Electricity', 'Water', 'Cooking gas', 'School fees', 'Transport', 'Health', 'Domestic help', 'Repairs', 'Other'] },
    group: { name: 'Church or Group', mode: 'mixed', in: ['Offering', 'Tithe', 'Dues', 'Donation', 'Pledge', 'Fundraising', 'Other'], out: ['Welfare', 'Transport', 'Refreshments', 'Venue', 'Equipment', 'Printing', 'Outreach', 'Other'] },
    business: { name: 'Small Business', mode: 'ie', in: ['Sales', 'Services', 'Other income'], out: ['Stock', 'Rent', 'Salaries', 'Transport', 'Utilities', 'Marketing', 'Bank charges', 'Tax', 'Other'] },
    event: { name: 'Event or Project', mode: 'out', in: ['Contributions', 'Sponsorship', 'Other'], out: ['Venue', 'Food and drinks', 'Decoration', 'Sound and media', 'Printing', 'Transport', 'Gifts', 'Other'] },
    vehicle: { name: 'Vehicle', mode: 'out', vehicles: true, in: ['Top-up', 'Reimbursement', 'Ride income'], out: ['Other'] },
    blank: { name: 'Blank', mode: 'mixed', in: [], out: [] }
  },

  // vehicle categories, added when vehicle tracking is on
  vcats: {
    out: ['Fuel', 'Servicing', 'Repairs', 'Parts', 'Tyres', 'Car wash', 'Insurance', 'Licence and papers', 'Parking and tolls', 'Driver'],
    in: ['Top-up', 'Reimbursement', 'Ride income']
  },

  // reminder presets: [title, category, every km, every months]
  presets: [
    ['Oil change', 'Servicing', 5000, 0], ['Insurance renewal', 'Insurance', 0, 12], ['Vehicle licence', 'Licence and papers', 0, 12],
    ['Roadworthiness', 'Licence and papers', 0, 12], ['Tyre rotation', 'Tyres', 10000, 0], ['Brake check', 'Repairs', 0, 6]
  ],

  // sample book: [days ago, in/out, amount, category, remark, odometer km, litres, payment mode index, is service]
  sample_name: 'Car and upkeep (sample)',
  sample: [
    [-40, 'in', 250000, 'Salary', 'Monthly upkeep', 0, 0, 1],
    [-38, 'out', 40000, 'Fuel', 'Full tank', 84250, 40, 2],
    [-34, 'out', 18500, 'Food', 'Market', 0, 0, 0],
    [-30, 'out', 65000, 'Servicing', 'Oil and filter change', 84980, 0, 1, true],
    [-26, 'out', 38000, 'Fuel', 'Fuel', 85120, 38, 2],
    [-20, 'out', 18000, 'Tyres', 'Puncture and wheel balancing', 85390, 0, 0],
    [-12, 'in', 250000, 'Salary', 'Monthly upkeep', 0, 0, 1],
    [-10, 'out', 41000, 'Fuel', 'Fuel', 85560, 41, 2],
    [-8, 'out', 5000, 'Airtime and data', 'Data bundle', 0, 0, 1],
    [-6, 'out', 20000, 'Giving', 'Sunday offering', 0, 0, 0],
    [-4, 'out', 39000, 'Fuel', 'Fuel', 85990, 39, 2],
    [-1, 'out', 3500, 'Car wash', 'Car wash and haircut', 0, 0, 0]
  ]
};
