/**
 * warriorAnimController3D.js
 * Manages THREE.AnimationMixer & smooth cross-fade transitions
 * between Idle, Walk, and Punch clips for each humanoid warrior.
 */
(function (global) {
  function WarriorAnimController3D(model, clips) {
    this.model = model;
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};
    this.currentName = null;

    if (clips) {
      if (clips.idle) {
        const a = this.mixer.clipAction(clips.idle);
        a.loop = THREE.LoopRepeat;
        this.actions.idle = a;
      }
      if (clips.walk) {
        const a = this.mixer.clipAction(clips.walk);
        a.loop = THREE.LoopRepeat;
        this.actions.walk = a;
      }
      if (clips.punch) {
        const a = this.mixer.clipAction(clips.punch);
        a.loop = THREE.LoopOnce;
        a.clampWhenFinished = true;
        this.actions.punch = a;
      }
    }

    // Start in Idle by default
    if (this.actions.idle) {
      this.play('idle', 0);
    }
  }

  WarriorAnimController3D.prototype.play = function (name, fadeSeconds = 0.2) {
    const next = this.actions[name];
    if (!next || this.currentName === name) return;

    const prev = this.currentName ? this.actions[this.currentName] : null;
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();

    if (prev && fadeSeconds > 0) {
      prev.crossFadeTo(next, fadeSeconds, false);
    } else if (prev) {
      prev.stop();
    }

    this.currentName = name;
  };

  WarriorAnimController3D.prototype.playWalk = function (speedMultiplier = 1.0) {
    this.play('walk', 0.15);
    if (this.actions.walk) {
      this.actions.walk.setEffectiveTimeScale(speedMultiplier);
    }
  };

  WarriorAnimController3D.prototype.playIdle = function () {
    this.play('idle', 0.2);
  };

  WarriorAnimController3D.prototype.playPunch = function () {
    if (!this.actions.punch) return;
    this.play('punch', 0.1);
    const onFinish = (e) => {
      if (e.action === this.actions.punch) {
        this.mixer.removeEventListener('finished', onFinish);
        this.playIdle();
      }
    };
    this.mixer.addEventListener('finished', onFinish);
  };

  WarriorAnimController3D.prototype.update = function (delta) {
    if (this.mixer && delta > 0) {
      this.mixer.update(delta);
    }
  };

  WarriorAnimController3D.prototype.dispose = function () {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.model);
    }
  };

  global.WarriorAnimController3D = WarriorAnimController3D;
})(window);
