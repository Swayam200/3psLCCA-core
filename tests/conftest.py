from __future__ import annotations

import copy

import pytest

from examples.from_dict.Input import Input
from examples.from_dict.Input_global import Input_global
from examples.from_dict.wpi import wpi


@pytest.fixture
def construction_costs() -> dict:
    return {
        "initial_construction_cost": 12_843_979.44,
        "initial_carbon_emissions_cost": 2_065_434.91,
        "superstructure_construction_cost": 9_356_038.92,
        "total_scrap_value": 2_164_095.02,
    }


@pytest.fixture
def global_input() -> dict:
    return copy.deepcopy(Input_global)


@pytest.fixture
def india_input() -> dict:
    return copy.deepcopy(Input)


@pytest.fixture
def india_wpi() -> dict:
    return copy.deepcopy(wpi)
