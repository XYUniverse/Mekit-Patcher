// SPDX-License-Identifier: GPL-3.0-only
// Independent reference logic for XYUniverse's original mechanics.
// Not an extraction of, or an integration with, any game executable.
#pragma once
#include <cstdint>
#include <vector>

namespace mekit {
enum class Direction : std::uint8_t { Up, Down, Left, Right, Front, Back };
enum class Mode : std::uint8_t { Toggle, Hold, Once };
enum class Logic : std::uint8_t { Or, And };
enum class Material : std::uint8_t { Normal, Metal, Stone, BrickRed, Grass, Dirt };
struct Vec3 { double x, y, z; };
Vec3 unit(Direction direction);
Direction opposite(Direction direction);

// Host constructs this mask from contacts on the button's outward face.
// Its adapter (contact detection, coordinate conversion) is not in this library.
using Contacts = std::uint8_t;
Contacts face(Direction direction);
struct ButtonConfig {
    int group = 1;
    Mode mode = Mode::Toggle;
    Logic logic = Logic::Or;
    Direction direction = Direction::Up;
};
class Button {
public:
    explicit Button(ButtonConfig config = {});
    const ButtonConfig& config() const noexcept { return config_; }
    bool active() const noexcept { return active_; }
    void update(Contacts contacts);
    void reset() noexcept;
private:
    ButtonConfig config_;
    bool pressed_ = false;
    bool active_ = false;
};

// Reference convention: all buttons in a group declare the same aggregation
// policy. Mixed policies are rejected until actual compatibility is established.
bool group_active(int group, const std::vector<Button>& buttons);

struct ActuatorConfig {
    int group = 1;
    Direction direction = Direction::Up;
    int distance = 1; // cells: 1..16
    int speed_quarters = 4; // 1..8: 0.25x..2.00x
    Material material = Material::Normal;
};
class Actuator {
public:
    explicit Actuator(ActuatorConfig config = {}, Vec3 origin = {0,0,0});
    const ActuatorConfig& config() const noexcept { return config_; }
    Vec3 origin() const noexcept { return origin_; }
    Vec3 target() const;
    Vec3 position() const;
    // base_speed is supplied by the integrating engine, in cells/s.
    void advance(bool active, double seconds, double base_speed);
    void reset() noexcept { travel_ = 0; }
private:
    ActuatorConfig config_;
    Vec3 origin_;
    double travel_ = 0;
};

// Only the axis/reversal policy is represented. The host retains responsibility
// for terrain, collision, timing, animation, death and actual locomotion.
class ABot {
public:
    ABot(Direction initial_heading, double speed, double blocked_seconds);
    Direction heading() const noexcept { return heading_; }
    Vec3 desired_velocity() const;
    void advance(bool blocked, double seconds);
    void reset() noexcept;
private:
    Direction initial_;
    Direction heading_;
    double speed_;
    double delay_;
    double blocked_time_ = 0;
    bool waiting_for_clear_ = false;
};
}
