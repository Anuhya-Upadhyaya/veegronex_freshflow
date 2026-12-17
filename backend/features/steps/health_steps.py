from behave import given, when, then
from fastapi.testclient import TestClient

@given("the FreshFlow API application is available")
def step_api_available(context):
    from app.main import app
    context.client = TestClient(app)

@when("I request the health endpoint")
def step_request_health(context):
    context.response = context.client.get("/health")

@then("the response status should be 200")
def step_status_ok(context):
    assert context.response.status_code == 200

@then("the response body should report healthy status")
def step_body_healthy(context):
    assert context.response.json() == {"status": "healthy"}
