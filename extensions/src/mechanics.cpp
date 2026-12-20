// SPDX-License-Identifier: GPL-3.0-only
#include "mekit/mechanics.hpp"
#include <algorithm>
#include <cmath>
#include <stdexcept>

namespace mekit {
namespace {
void group_check(int group) {
    if (group < 1 || group > 10) throw std::invalid_argument("group must be 1..10");
}
void nonnegative(double value) {
    if (!std::isfinite(value) || value < 0) throw std::invalid_argument("parameter must be finite and nonnegative");
}
bool horizontal(Direction direction) {
    return direction == Direction::Left || direction == Direction::Right ||
           direction == Direction::Front || direction == Direction::Back;
}
Vec3 along(Vec3 origin, Vec3 direction, double distance) {
    return {origin.x + direction.x * distance, origin.y + direction.y * distance,
            origin.z + direction.z * distance};
}
}
Vec3 unit(Direction direction) {
    switch (direction) {
    case Direction::Up: return {0,1,0};
    case Direction::Down: return {0,-1,0};
    case Direction::Left: return {-1,0,0};
    case Direction::Right: return {1,0,0};
    case Direction::Front: return {0,0,1};
    case Direction::Back: return {0,0,-1};
    }
    throw std::invalid_argument("invalid direction");
}
Direction opposite(Direction direction) {
    switch (direction) {
    case Direction::Up: return Direction::Down;
    case Direction::Down: return Direction::Up;
    case Direction::Left: return Direction::Right;
    case Direction::Right: return Direction::Left;
    case Direction::Front: return Direction::Back;
    case Direction::Back: return Direction::Front;
    }
    throw std::invalid_argument("invalid direction");
}
Contacts face(Direction direction) {
    unit(direction); // validate before shifting
    return static_cast<Contacts>(1u << static_cast<unsigned>(direction));
}
Button::Button(ButtonConfig config) : config_(config) {
    group_check(config.group);
    unit(config.direction);
    switch (config.mode) {
    case Mode::Toggle: case Mode::Hold: case Mode::Once: break;
    default: throw std::invalid_argument("invalid button mode");
    }
    switch (config.logic) {
    case Logic::Or: case Logic::And: break;
    default: throw std::invalid_argument("invalid group logic");
    }
}
void Button::update(Contacts contacts) {
    const bool pressed = (contacts & face(config_.direction)) != 0;
    const bool rising = pressed && !pressed_;
    switch (config_.mode) {
    case Mode::Toggle: if (rising) active_ = !active_; break;
    case Mode::Hold: active_ = pressed; break;
    case Mode::Once: if (rising) active_ = true; break;
    }
    pressed_ = pressed;
}
void Button::reset() noexcept { pressed_ = false; active_ = false; }
bool group_active(int group, const std::vector<Button>& buttons) {
    group_check(group);
    bool found = false, any = false, all = true;
    Logic policy = Logic::Or;
    for (const Button& button : buttons) {
        if (button.config().group != group) continue;
        if (found && button.config().logic != policy)
            throw std::invalid_argument("mixed AND/OR in same group is unspecified");
        policy = button.config().logic;
        found = true;
        any = any || button.active();
        all = all && button.active();
    }
    return found && (policy == Logic::And ? all : any);
}
Actuator::Actuator(ActuatorConfig config, Vec3 origin) : config_(config), origin_(origin) {
    group_check(config.group);
    unit(config.direction);
    if (config.distance < 1 || config.distance > 16)
        throw std::invalid_argument("distance must be 1..16");
    if (config.speed_quarters < 1 || config.speed_quarters > 8)
        throw std::invalid_argument("speed must be 0.25x..2x");
    switch (config.material) {
    case Material::Normal: case Material::Metal: case Material::Stone:
    case Material::BrickRed: case Material::Grass: case Material::Dirt: break;
    default: throw std::invalid_argument("invalid material");
    }
    if (!std::isfinite(origin.x) || !std::isfinite(origin.y) || !std::isfinite(origin.z))
        throw std::invalid_argument("nonfinite origin");
}
Vec3 Actuator::position() const { return along(origin_, unit(config_.direction), travel_); }
Vec3 Actuator::target() const { return along(origin_, unit(config_.direction), config_.distance); }
void Actuator::advance(bool active, double seconds, double base_speed) {
    nonnegative(seconds);
    nonnegative(base_speed);
    if (seconds == 0 || base_speed == 0) return;
    const double step = seconds * (base_speed * (config_.speed_quarters / 4.0));
    const double destination = active ? config_.distance : 0;
    if (travel_ < destination) travel_ = std::min(destination, travel_ + step);
    else if (travel_ > destination) travel_ = std::max(destination, travel_ - step);
}
ABot::ABot(Direction initial_heading, double speed, double blocked_seconds)
    : initial_(initial_heading), heading_(initial_heading), speed_(speed), delay_(blocked_seconds) {
    if (!horizontal(initial_heading)) throw std::invalid_argument("heading must be horizontal");
    nonnegative(speed);
    nonnegative(blocked_seconds);
}
Vec3 ABot::desired_velocity() const { return along({0,0,0}, unit(heading_), speed_); }
void ABot::advance(bool blocked, double seconds) {
    nonnegative(seconds);
    if (!blocked) { blocked_time_ = 0; waiting_for_clear_ = false; return; }
    // One reversal per continuous blocked episode; the host may explicitly
    // report a clear path after the turn. This is a provisional convention.
    if (waiting_for_clear_) return;
    blocked_time_ += seconds;
    if (blocked_time_ >= delay_) {
        heading_ = opposite(heading_);
        blocked_time_ = 0;
        waiting_for_clear_ = true;
    }
}
void ABot::reset() noexcept {
    heading_ = initial_;
    blocked_time_ = 0;
    waiting_for_clear_ = false;
}
}
