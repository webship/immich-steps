// A feature file, a scenario (file:line), a folder or a rerun file named on
// the command line of cucumber-js runs alone: `npx cucumber-js
// tests/features/app.feature`. cucumber-js 12 adds the paths of the
// command line to the `paths` of this file instead of using them alone, so
// `paths` is left empty when the command line names any, as in webship-js.
const OPTIONS_WITH_A_VALUE = new Set([
  '-c', '--config', '-f', '--format', '--format-options', '--i18n-keywords',
  '-i', '--import', '-l', '--loader', '--language', '--name', '--order',
  '-p', '--profile', '--parallel', '--plugin', '--plugin-options',
  '-r', '--require', '--require-module', '--retry', '--retry-tag-filter',
  '--shard', '-t', '--tags', '--world-parameters',
]);

function commandLinePaths() {
  // Only when cucumber-js itself runs, not when another script reads this file.
  if (!/cucumber(-js|\.js)?$/.test(String(process.argv[1] || ''))) return [];
  const args = process.argv.slice(2);
  const paths = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith('-')) {
      if (OPTIONS_WITH_A_VALUE.has(args[i])) i += 1;
    } else {
      paths.push(args[i]);
    }
  }
  return paths;
}

// The default is the demo of this repository: Immich v3.4.2 as it ships, machine learning off (its server, its
// Postgres with the vector extensions, valkey), started by .github/scripts/build-demo.sh at http://127.0.0.1:8502.
// LAUNCH_URL points the suite at another library (the one the Webship Workspace's plugin builds).
const launchUrl = process.env.LAUNCH_URL || 'http://127.0.0.1:8502';

module.exports = {
  default: {
    // The step timeout is webship-js's (45 s, set when it loads): WEBSHIP_STEP_TIMEOUT=<milliseconds> changes it; a `timeout` key here is ignored.
    requireModule: ['tsx/cjs'],
    require: [
      'node_modules/webship-js/tests/step-definitions/**/*.js',          // Webship-js core step definitions (auto HTML report on exit; disable: WEBSHIP_REPORT_DISABLE=1).
      'tests/step-definitions/**/*.js',                                  // The step definitions of this pack.
    ],
    // FEATURES=tests/features/a.feature,tests/features/b.feature runs a subset too.
    paths: process.env.FEATURES ? process.env.FEATURES.split(',') : (commandLinePaths().length ? [] : ['tests/features/**/*.feature']),
    // CUCUMBER_TAGS=@critical runs a lane. The default leaves out work in progress, the assertions
    // that must fail (tests/check-must-fail.js runs them) and the scenarios of a browser without JavaScript
    // (JAVASCRIPT=off with CUCUMBER_TAGS='not @wip and not @must-fail and not @needs-javascript' runs those:
    // the API's, since every page of the library needs JavaScript; not @javascript, which webship-js reads
    // as "fail the scenario on any browser error").
    tags: process.env.CUCUMBER_TAGS || 'not @wip and not @must-fail and not @no-javascript',
    format: [
      '@cucumber/pretty-formatter',
      // REPORT_NAME=must-fail keeps the report of another run (tests/check-must-fail.js) apart.
      `json:tests/reports/${process.env.REPORT_NAME || 'cucumber_report'}.json`,
    ],
    formatOptions: {
      // Colours follow the terminal (GitHub Actions counts as one); FORCE_COLOR=1
      // or FORCE_COLOR=0 sets them. cucumber-js 12 deprecated `colorsEnabled`.
      theme: {
        'feature keyword': ['bold', 'blue'],
        'feature name': ['blue', 'underline'],
        'feature description': ['blueBright'],
        'scenario keyword': ['bold', 'magenta'],
        'scenario name': ['magenta', 'underline'],
        'step keyword': ['bold', 'green'],
        'step text': ['greenBright', 'italic'],
      },
    },
    worldParameters: {
      launchUrl,
      // The accounts the scenarios name ("admin", "user"), from the environment; the defaults are the demo's.
      // "admin" is the library's first admin, the managing account of @removes-test-content.
      users: {
        admin: { email: process.env.IMMICH_ADMIN_EMAIL || 'admin@example.com', password: process.env.IMMICH_ADMIN_PASSWORD },
        user: { email: process.env.IMMICH_USER_EMAIL || 'user@example.com', password: process.env.IMMICH_USER_PASSWORD },
      },
      // The settings of this pack (each has a default; the README lists them).
      immich: {
        // Where the files a scenario uploads are: the project's own folder first, then the pack's (three test photos).
        fixtures: 'tests/fixtures',
        manager: 'admin',
        // The pack's own wait lengths (milliseconds): an upload to be answered, and the library's jobs to finish with
        // it, each kept below webship-js's 45 s step timeout. IMMICH_WAIT_UPLOAD and IMMICH_WAIT_PROCESS change them.
        waits: { upload: 30000, process: 40000 },
      },
      // Video of the browser: 'off', 'on', 'on-failure' or 'tag' (scenarios tagged @video; @no-video opts out).
      video: { mode: process.env.WEBSHIP_VIDEO || 'off', dir: './videos', size: { width: 1280, height: 720 }, filenamePattern: '{datetime}.{feature_file}.{scenario}.{status}.{ext}' },
      // JavaScript errors the page raises: 'warn' reports them, 'fail' fails the scenario, 'off' ignores them;
      // @js-fail, @js-warn and @js-off per scenario. This pack's own suite fails on any browser error; a scenario
      // that expects a refused request (which the browser logs as a console error) is tagged @js-warn and says why.
      javascript: {
        mode: process.env.WEBSHIP_JS_ERROR_MODE || 'fail',
        levels: ['error'],
        beforeScenario: false,
        afterScenario: true,
      },
      // The waits webship-js adds around each page, scenario and step (milliseconds). The steps of
      // this pack wait on the app itself (its calls to the API, its messages, the pages it loads).
      // The wait lengths of webship-js's waitBudget(), in milliseconds, which the pack's waits take: lookup (a message,
      // a dialog), step (a photo to show, a call of the page) and page (a page to draw itself). WEBSHIP_WAIT_LOOKUP,
      // WEBSHIP_WAIT_STEP and WEBSHIP_WAIT_PAGE change them.
      timeouts: {
        lookup: 10000,
        step: 15000,
        page: 20000,
      },
      minWaitTime: {
        page: 3000,
        before_scenario: 0,
        after_scenario: 0,
        before_step: 0,
        after_step: 0,
      },
      selectors: {
        css: {},
        xpath: {},
        filesPath: './tests/selectors/',
        files: [],
        offset: 60,
        breakpoints: {
          xs:   { width: 375,  height: 667  },
          sm:   { width: 576,  height: 800  },
          md:   { width: 768,  height: 1024 },
          lg:   { width: 992,  height: 768  },
          xl:   { width: 1200, height: 900, default: true },
          xxl:  { width: 1400, height: 900  },
          xxxl: { width: 1920, height: 1080 },
        },
      },
      screenshot: {
        dir: './screenshots',
        purge: false,
        onFailed: true,
        onEveryStep: false,
        alwaysFullscreen: false,
        failedPrefix: 'failed_',
        filenamePattern: '{datetime}.{feature_file}.feature_{step_line}.{ext}',
        filenamePatternFailed: '{failed_prefix}{datetime}.{feature_file}.feature_{step_line}.{ext}',
        infoTypes: '',
      },
    },
  },
};
