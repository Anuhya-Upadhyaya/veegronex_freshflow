Feature: FreshFlow API availability
  As a FreshFlow client
  I want to check whether the API is available
  So that the client can detect an unavailable backend

  Scenario: API health endpoint reports healthy
    Given the FreshFlow API application is available
    When I request the health endpoint
    Then the response status should be 200
    And the response body should report healthy status
