from packages.py.compat import Board, Module, check_compatibility

ESP32 = Board("esp32", 3.3, 3.3, frozenset({"I2C", "SPI", "UART", "GPIO"}), current_budget_ma=500)


def test_rejects_five_volt_logic_on_esp32():
    report = check_compatibility(
        ESP32, [Module("five-volt-sensor", "5V", 4.5, 5.5, frozenset({"I2C"}))]
    )
    assert not report.ok
    assert report.issues[0].rule_id == "logic_level_mismatch"


def test_accepts_three_point_three_i2c_module():
    report = check_compatibility(
        ESP32, [Module("pressure-sensor", "3.3V", 1.8, 3.6, frozenset({"I2C"}))]
    )
    assert report.ok


def test_detects_i2c_conflict_and_current_overload():
    modules = [
        Module(
            "sensor-a", "3.3V", 1.8, 3.6, frozenset({"I2C"}), i2c_address=0x76, current_max_ma=300
        ),
        Module(
            "sensor-b", "3.3V", 1.8, 3.6, frozenset({"I2C"}), i2c_address=0x76, current_max_ma=300
        ),
    ]
    report = check_compatibility(ESP32, modules)
    assert {issue.rule_id for issue in report.issues} == {"i2c_address_conflict", "current_budget"}
