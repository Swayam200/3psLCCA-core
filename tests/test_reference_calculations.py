from __future__ import annotations

import pytest

from three_ps_lcca_core.core.main import run_full_lcc_analysis


EXPECTED_STAGES = {
    "initial_stage",
    "use_stage",
    "reconstruction",
    "end_of_life",
    "warnings",
    "notes",
}


def test_global_reference_calculation(global_input: dict, construction_costs: dict) -> None:
    result = run_full_lcc_analysis(
        global_input,
        construction_costs.copy(),
        wpi=None,
        debug=False,
    )

    assert set(result) == EXPECTED_STAGES
    assert result["initial_stage"]["economic"]["initial_construction_cost"] == pytest.approx(
        12_843_979.44
    )
    assert result["initial_stage"]["social"]["initial_road_user_cost"] == pytest.approx(
        20_064_546.22
    )
    assert result["end_of_life"]["economic"]["total_scrap_value"] == pytest.approx(
        240_214.54722
    )


def test_india_reference_calculation(
    india_input: dict,
    india_wpi: dict,
    construction_costs: dict,
) -> None:
    result = run_full_lcc_analysis(
        india_input,
        construction_costs.copy(),
        wpi=india_wpi,
        debug=False,
    )

    assert set(result) == EXPECTED_STAGES
    assert result["initial_stage"]["social"]["initial_road_user_cost"] == pytest.approx(
        132_466.08
    )
    assert result["initial_stage"]["environmental"][
        "initial_vehicular_emission_cost"
    ] == pytest.approx(4_444.43)
    assert result["end_of_life"]["social"]["ruc_demolition"] == pytest.approx(
        917_989.9
    )


def test_zero_traffic_short_circuits_road_user_cost(
    india_input: dict,
    india_wpi: dict,
    construction_costs: dict,
) -> None:
    vehicles = india_input["traffic_and_road_data"]["vehicle_data"]
    for vehicle in vehicles.values():
        vehicle["vehicles_per_day"] = 0
        vehicle["accident_percentage"] = 0

    result = run_full_lcc_analysis(
        india_input,
        construction_costs.copy(),
        wpi=india_wpi,
        debug=False,
    )

    assert result["initial_stage"]["social"]["initial_road_user_cost"] == 0
    assert result["initial_stage"]["environmental"]["initial_vehicular_emission_cost"] == 0


def test_invalid_input_returns_a_clear_error(construction_costs: dict) -> None:
    with pytest.raises(ValueError, match="Missing 'general_parameters' block"):
        run_full_lcc_analysis({}, construction_costs.copy(), debug=False)
