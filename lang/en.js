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
  phase1: 'Phase 1', update_ready: 'A new version is ready.',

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
