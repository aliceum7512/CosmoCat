/**
 * @file Main scene controller for your application
 * @description This is where you connect models to views.
 * This is done mainly by defining your model view spec and interaction modes.
 */
import {MainSceneModel} from "./MainSceneModel";
import {
    ADragInteraction,
    AGLContext,
    AInteractionEvent,
    AKeyboardInteraction,
    Color,
    GetAppState,
    Quaternion
} from "../../../anigraph";
import {BaseSceneController} from "../../HelperClasses";
import {CustomNode1Model, CustomNode1View} from "../Nodes/CustomNode1";
import {ADebugInteractionMode} from "../../../anigraph/starter";
import {CustomInteractionMode} from "../InteractionModes/CustomInteractionMode";
import { PlayerInteractionMode } from "../InteractionModes/PlayerInteractionMode";

import {MazeClickInteractionMode} from "../InteractionModes/MazeClickInteractionMode";

import {ExampleClickInteractionMode, ExampleLoadedCharacterModel, ExampleLoadedView} from "../../Examples"
import {TerrainModel, TerrainView} from "../Nodes";
import {WallModel, WallView} from "../Nodes";
import {TreasureModel, TreasureView} from "../Nodes/Treasures";

// Parameters for multipass rendering of mirror
const RenderTargetWidth:number=512;
const RenderTargetHeight:number=512;
/**
 * This is your Main Controller class. The scene controller is responsible for managing user input with the keyboard
 * and mouse, as well as making sure that the view hierarchy matches the model heirarchy.
 */
export class MainSceneController extends BaseSceneController{
    // number keeps track of which target is texture and which one is destination for multi-pass rendering
    currentRenderTargetTextureIndex:number=0;

    get model():MainSceneModel{ return this._model as MainSceneModel; }

    get player(){ return this.model.player;}


    /**
     * The main customization you might do here would be to set the background color or set a background image.
     * @returns {Promise<void>}
     */
    async initScene(): Promise<void> {
        await super.initScene();
        this.loadSpaceSkymap()
    }

    /**
     * Specifies what view classes to use for different model class.
     * If you create custom models and views, you will need to link them here by calling `addModelViewSpec` with the
     * model class as the first argument and the view class as the second.
     */
    initModelViewSpecs() {
        super.initModelViewSpecs();
        this.addModelViewSpec(CustomNode1Model, CustomNode1View);

        // View for terrain
        this.addModelViewSpec(TerrainModel, TerrainView);

        // View for player/dragon
        this.addModelViewSpec(ExampleLoadedCharacterModel, ExampleLoadedView)

        // View for Walls
        this.addModelViewSpec(WallModel, WallView)

        // view for treasure
        this.addModelViewSpec(TreasureModel, TreasureView)

    }

    /**
     * Set up resources/buffers for multipass rendering
     * @returns {Promise<void>}
     */
    async initRendering(): Promise<void> {
        await super.initRendering(); // initScene will be called here
        await this.initMultipassEffect(); // create our postprocessing material here
    }

    /**
     * Here we allocate resources for our multipass effect and bind them to the appropriate shader material
     * @returns {Promise<void>}
     */
    async initMultipassEffect(){
        let appState = GetAppState();

        /**
         * Let's create two render targets. Each render target is a texture / buffer that we can render to and use as a texture.
         * We are making two so that we can use them in a dual-buffer way. That means that during one frame we will render
         * to one of the buffers and read from the other, and the next frame we will switch which one we read and which one we write.
         * Note that we could create more than one of these if we wanted. Also, you can create them yourself and save
         * them to your own variable, but here we are using a convenience function that adds a new render target to this.renderTargets
         * @type {ARenderTarget}
         */
        this.addRenderTarget(RenderTargetWidth, RenderTargetHeight);
        this.addRenderTarget(RenderTargetWidth, RenderTargetHeight);
        this.addRenderTarget(RenderTargetWidth, RenderTargetHeight);

    }

    /**
     * Callback when user clicks
     * @param event
     */
    onClick(event:AInteractionEvent){
        // Keep this focus event line. This will select the canvas and make it the recipient of keyboard events.
        this.eventTarget.focus();

        // This is how we get the current cursor position from the interaction event
        let cursorPosition = event.ndcCursor?.times(this.model.sceneScale);

        if(cursorPosition){
            console.log('hi')
            console.log(`Click at ${cursorPosition.elements[0], cursorPosition.elements[1]}`);
        }

        this.model.signalComponentUpdate();
    }

    onAnimationFrameCallback(context:AGLContext) {
        /**
         * let's update the model...
         */
        this.model.timeUpdate(this.model.clock.time);

        /**
         * and let's update the controller...
         * This will mostly update any interactions that depend on time.
         * Keep in mind that the model and controller run on separate clocks for this, since we may
         * want to pause our model's clock and continue interacting with the scene (e.g., moving the camera around).
         */
        this.timeUpdate();

        // ############# //-- Multipass Mirrors --\\ ############## \\

        // overhead cam walls will fill the first buffer
        // mirror will fill the second buffer
        let interIndex = (this.currentRenderTargetTextureIndex+1)%3;
        let finalIndex = (this.currentRenderTargetTextureIndex+2)%3;

        let currentFirstBuffer = this.renderTargets[this.currentRenderTargetTextureIndex];
        let currentSecondBuffer = this.renderTargets[interIndex]
        let currentFinalBuffer = this.renderTargets[finalIndex];


        this.currentRenderTargetTextureIndex = interIndex;

        // TODO: make mirror invisible

        // normal human mode
        if (this.model.stangeMode) {
            // ------------ First Pass ------------ \\
            // Overhead camera will fill the first buffer
            this.model.prepForSecondPass(currentFirstBuffer)
            this.setCurrentRenderTarget(currentSecondBuffer)
            context.renderer.clear()
            context.renderer.render(this.getThreeJSScene(), this.getThreeJSCamera(this.model.overheadCamera))

            // ------------ Second Pass ------------ \\
            // Mirrors will fill the second buffer
            this.model.terrain.visible = false
            this.model.prepForFirstPass(currentSecondBuffer)
            this.setCurrentRenderTarget(currentFinalBuffer)
            context.renderer.clear()
            context.renderer.render(this.getThreeJSScene(), this.getThreeJSCamera(this.model.mirrorGroundCamera))
        }
        // Normal mirroring and overhanging mirror
        else {
            // ------------ Second Pass ------------ \\
            // Mirrors will fill the second buffer
            this.model.terrain.visible = false
            this.model.prepForFirstPass(currentFirstBuffer)
            this.setCurrentRenderTarget(currentSecondBuffer)
            context.renderer.clear()
            context.renderer.render(this.getThreeJSScene(), this.getThreeJSCamera(this.model.mirrorGroundCamera))

            // ------------ First Pass ------------ \\
            // Overhead camera will fill the first buffer
            this.model.prepForSecondPass(currentSecondBuffer)
            this.setCurrentRenderTarget(currentFinalBuffer)
            context.renderer.clear()
            context.renderer.render(this.getThreeJSScene(), this.getThreeJSCamera(this.model.overheadCamera))
        }


        // ------------ Final Pass ------------ \\
        this.model.terrain.visible = true
        this.setCurrentRenderTarget(null); // make screen our render target again
        this.model.prepForFinalPass(currentFinalBuffer)
        context.renderer.clear();
        context.renderer.render(this.getThreeJSScene(), this.getThreeJSCamera());


    }

    loadSpaceSkymap(){
        /**
         * Set up the skybox background
         */
        let urls = [];
        for(let i=0;i<6; i++) {
            urls.push("./images/cube/spaceface/spaceface.jpg")
        }
        this.initSkyBoxCubeMap(
            urls, Quaternion.RotationX(Math.PI*0.5)
        );
    }

    initInteractions() {
        super.initInteractions();

        /**
         * This code adds the Player interaction mode and sets it as the current active mode
         */
        let playerInteractionMode = new PlayerInteractionMode(this);
        playerInteractionMode.cameraTarget = this.model.player;
        this.defineInteractionMode("Player", playerInteractionMode);

        /**
         * Add an instance of our custom interaction mode
         */
        this.defineInteractionMode(CustomInteractionMode.MODE_NAME, CustomInteractionMode.Create(this));
        this.defineInteractionMode(MazeClickInteractionMode.MODE_NAME, MazeClickInteractionMode.Create(this));
        this.setCurrentInteractionMode(ADebugInteractionMode.NameInGUI);
    }
}
