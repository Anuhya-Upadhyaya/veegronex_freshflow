
import requests
from pact import Consumer, Provider


def test_frontend_health_expectation_generates_pact_contract(tmp_path):
    pact = Consumer("FreshFlowFrontend").has_pact_with(
        Provider("FreshFlowAPI"),
        pact_dir=str(tmp_path),
    )

    (
        pact
        .upon_receiving("a request for the API health status")
        .with_request("GET", "/health")
        .will_respond_with(
            200,
            headers={"Content-Type": "application/json"},
            body={"status": "healthy"},
        )
    )

    pact.start_service()

    try:
        # Activate the registered interaction while sending the request.
        with pact:
            response = requests.get(
                pact.uri + "/health",
                timeout=10,
            )

            assert response.status_code == 200, (
                f"Expected HTTP 200, received {response.status_code}. "
                f"Response: {response.text}"
            )
            assert response.json() == {"status": "healthy"}

        pact.verify()

    finally:
        pact.stop_service()
