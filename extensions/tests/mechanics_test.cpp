// SPDX-License-Identifier: GPL-3.0-only
#include "mekit/mechanics.hpp"
#include <array>
#include <cmath>
#include <iostream>
#include <stdexcept>
#include <limits>
using namespace mekit;
int count = 0;
void check(bool b, const char* label) {
    ++count;
    if (!b) throw std::runtime_error(label);
}
template <class F> void rejects(F f, const char* label) {
    bool rejected = false;
    try { f(); } catch (const std::invalid_argument&) { rejected = true; }
    check(rejected, label);
}
bool eq(Vec3 a, Vec3 b) {
    return std::abs(a.x-b.x)<1e-9 && std::abs(a.y-b.y)<1e-9 && std::abs(a.z-b.z)<1e-9;
}
int main() {
    const std::array<Direction,6> dirs{Direction::Up,Direction::Down,Direction::Left,Direction::Right,Direction::Front,Direction::Back};
    for (auto d: dirs) {
        auto hit=face(d);
        Button t({1,Mode::Toggle,Logic::Or,d});
        t.update(face(opposite(d))); check(!t.active(),"wrong face");
        t.update(hit); check(t.active(),"toggle press");
        t.update(hit); check(t.active(),"no repeated toggle");
        t.update(0); check(t.active(),"toggle release");
        t.update(hit); check(!t.active(),"second toggle");
        Button h({1,Mode::Hold,Logic::Or,d});
        h.update(hit); check(h.active(),"hold press");
        h.update(0); check(!h.active(),"hold release");
        Button o({1,Mode::Once,Logic::Or,d});
        o.update(hit); o.update(0); o.update(hit); check(o.active(),"once latched");
        o.reset(); check(!o.active(),"once reset");
        Actuator a({1,d,16,8,Material::Grass},{2,3,4});
        auto origin=a.origin(); auto v=unit(d);
        a.advance(true,1,1); check(eq(a.position(),{origin.x+2*v.x,origin.y+2*v.y,origin.z+2*v.z}),"2x speed");
        a.advance(true,1e6,1); check(eq(a.position(),a.target()),"target clamp");
        a.advance(false,1,1); check(!eq(a.position(),a.target()),"reverse immediately");
        a.advance(false,1e6,1); check(eq(a.position(),origin),"return home");
        check(a.config().material==Material::Grass,"material value");
        check(a.config().direction==d,"copy direction");
    }
    for(auto lg:{Logic::And,Logic::Or}) {
        std::vector<Button> b;
        b.emplace_back(ButtonConfig{2,Mode::Hold,lg,Direction::Front});
        b.emplace_back(ButtonConfig{2,Mode::Once,lg,Direction::Back});
        b.emplace_back(ButtonConfig{3,Mode::Hold,Logic::Or,Direction::Up});
        check(!group_active(2,b),"initial group");
        b[2].update(face(Direction::Up)); check(!group_active(2,b),"group isolation");
        b[0].update(face(Direction::Front)); check(group_active(2,b)==(lg==Logic::Or),"one active");
        b[1].update(face(Direction::Back)); check(group_active(2,b),"both active");
        b[0].update(0); check(group_active(2,b)==(lg==Logic::Or),"release one");
        check(!group_active(10,b),"empty group");
    }
    rejects([]{Button b({0});},"group validation");
    rejects([]{Button b({1,Mode(99)});},"mode validation");
    rejects([]{face(Direction(99));},"direction validation");
    rejects([]{Actuator a({1,Direction::Up,17});},"distance validation");
    rejects([]{Actuator a({1,Direction::Up,1,0});},"speed validation");
    rejects([]{Actuator a; a.advance(true,-1,1);},"negative time");
    rejects([]{Actuator a; a.advance(true,1,std::numeric_limits<double>::quiet_NaN());},"nan speed");
    rejects([]{
        std::vector<Button> b{Button({1,Mode::Hold,Logic::Or}),Button({1,Mode::Hold,Logic::And})};
        group_active(1,b);
    },"mixed mode explicit failure");
    Actuator a({5,Direction::Right,3,1,Material::Metal});
    a.advance(true,2,1); check(eq(a.position(),{0.5,0,0}),"quarter speed");
    a.advance(false,0,1); check(eq(a.position(),{0.5,0,0}),"zero time");
    a.advance(false,1,1); check(eq(a.position(),{0.25,0,0}),"mid-stroke reversal");
    a.advance(true,1,1); check(eq(a.position(),{0.5,0,0}),"resume from current position");
    Actuator clone(a.config()); check(clone.config().group==5 && clone.config().distance==3 &&
        clone.config().speed_quarters==1 && clone.config().material==Material::Metal &&
        clone.config().direction==Direction::Right,"copy preserves actuator parameters");
    Button bc({10,Mode::Once,Logic::And,Direction::Down});
    Button bcopy(bc.config()); check(bcopy.config().group==10 && bcopy.config().mode==Mode::Once &&
        bcopy.config().logic==Logic::And && bcopy.config().direction==Direction::Down,"copy preserves button parameters");
    for(auto d:{Direction::Left,Direction::Right,Direction::Front,Direction::Back}) {
        ABot bot(d,2,0.5);
        bot.advance(true,0.25); check(bot.heading()==d,"no premature turn");
        bot.advance(true,0.25); check(bot.heading()==opposite(d),"180 turn");
        bot.advance(true,10); check(bot.heading()==opposite(d),"debounced collision");
        bot.advance(false,0); bot.advance(true,1); check(bot.heading()==d,"second 180");
        bot.reset(); check(bot.heading()==d,"reset heading");
        auto v=unit(d); check(eq(bot.desired_velocity(),{2*v.x,2*v.y,2*v.z}),"speed supplied by host");
    }
    rejects([]{ABot b(Direction::Up,1,1);},"vertical heading unsupported");
    std::cout<<"mechanics: "<<count<<" checks passed\n";
}
