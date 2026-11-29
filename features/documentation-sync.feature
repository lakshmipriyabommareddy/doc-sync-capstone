Feature: Documentation sync from the Billing API source
  As an API maintainer
  I want docs/API.md generated from sources/billing-api.json
  So that the reference never drifts from the source of truth

  Background:
    Given the repository contains sources/billing-api.json

  @cli @FR-1 @FR-2
  Scenario: Generate the document
    When I run the sync
    Then docs/API.md starts with "# Billing API"
    And every endpoint has Method, Path, Summary, Auth and Owner lines

  @cli @FR-3
  Scenario: Missing owner is shown as Not Found
    Given the POST /invoices endpoint has no owner
    When I run the sync
    Then the Owner line of POST /invoices reads "Not Found"

  @cli @FR-4
  Scenario Outline: Secrets are never published
    Given the source auth value is "<value>"
    When I run the sync
    Then the document does not contain "<value>"
    And the Auth line reads "Not Found"

    Examples:
      | value                       |
      | Bearer abc123def456ghi      |
      | Basic dXNlcjpwYXNzd29yZA==  |
      | api_key=abcd1234efgh        |

  @cli @FR-4
  Scenario: Descriptive auth text is kept
    Given the source auth value is "Bearer token required"
    When I run the sync
    Then the Auth line reads "Bearer token required"

  @cli @FR-5
  Scenario: Empty endpoint list
    Given the source contains no endpoints
    When I run the sync
    Then the document contains "No endpoints are defined."

  @cli @FR-6
  Scenario: Invalid source leaves the previous document untouched
    Given a document was generated earlier
    And the source is not valid JSON
    When I run the sync
    Then the command fails with a clear message
    And the previous document is unchanged

  @api @FR-9 @NFR-3
  Scenario: Cross-site sync requests are refused
    When a page from "http://evil.example" posts to /api/sync
    Then the response status is 403

  @ui @FR-10 @FR-11
  Scenario: Maintainer syncs from the web console
    Given I open the Documentation Sync Console
    When I press "Sync now"
    Then I see "Sync complete: 2 endpoint(s) checked, 1 Not Found."
    And the history table shows a row with status "ok"

  @ui @FR-10
  Scenario: Not Found cells are highlighted
    Given I open the Documentation Sync Console
    Then the Owner cell of POST /invoices shows "Not Found"

  @ui @FR-13
  Scenario: Not Found summary badge for the default source
    Given I open the Documentation Sync Console
    Then the header badge shows "1 field Not Found"

  @ui @FR-13
  Scenario: Badge shows zero when every field is present
    Given every endpoint field in the source has a value
    When I open the Documentation Sync Console
    Then the header badge shows "0 fields Not Found"

  @ui @FR-13
  Scenario: Badge counts every Not Found field, including redacted secrets
    Given the source has an empty summary, a null owner and a credential in auth
    When I open the Documentation Sync Console
    Then the header badge shows "3 fields Not Found"

  @ui @FR-13
  Scenario: Badge follows the table after a sync
    Given I open the Documentation Sync Console
    And the source is changed so that every field has a value
    When I press "Sync now"
    Then the header badge shows "0 fields Not Found"

  @ui @FR-13
  Scenario: Badge never shows a number when the endpoints cannot be read
    Given the source is not valid JSON
    When I open the Documentation Sync Console
    Then the header badge shows "Not Found count unavailable"

  @ui @NFR-5
  Scenario: Source content is rendered as text, not HTML
    Given the source summary is "<img src=x onerror=alert(1)>"
    When I open the Documentation Sync Console
    Then the summary appears as literal text
    And no script runs
