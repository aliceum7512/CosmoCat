/**
 * @file Main scene model
 * @description Main model for your application
 */

import {
    ACameraModel, ACamera,
    AMaterialManager,
    AppState,
    AShaderMaterial, ATriangleMeshModel,
    Color,
    GetAppState,
    NodeTransform3D,
    Particle3D,
    Quaternion,
    V3,
    Vec2, V2, VertexArray3D, Vec3, AInteractionEvent,
    BoundingBox3D, Mat4
} from "../../../anigraph";
import {ABasicSceneModel} from "../../../anigraph/starter";
import {AddExampleControlPanelSpecs} from "../../../ControlPanelExamples";
import {BaseSceneModel, CharacterModel} from "../../HelperClasses";
import {CustomNode1Model} from "../Nodes/CustomNode1";
import {UpdateGUIJSX, UpdateGUIJSXWithCameraPosition} from "../../Examples/GUIHelpers";
import {TerrainModel, WallModel, Maze} from "../Nodes";
import {
    ExampleLoadedCharacterModel,
} from "../../Examples";
import {CharacterModelInterface} from "../../HelperClasses";
import {ABlinnPhongShaderModel} from "../../../anigraph/rendering/shadermodels";
import {ARenderTarget} from "../../../anigraph/rendering/multipass/ARenderTarget";
import {TreasureModel} from "../Nodes/Treasures";
import {random} from "tinycolor2";
import {randInt} from "three/src/math/MathUtils";

enum TEXTURES{
    TERRAIN="ground",
    MAZE="MAZE"
}


const GlobalViewKey:string="Enable Global View"
const MirroredGround:string="Enable Ground Mirror"
const StrangeMode:string = "Doctor Strange"

/**
 * This is your Main Model class. The scene model is the main data model for your application. It is the root for a
 * hierarchy of models that make up your scene/
 */
export class MainSceneModel extends BaseSceneModel{
    // Maze
    maze!:Maze
    mazeMaterial!: AShaderMaterial
    walls: WallModel[] = []
    mazeHallWidth = 3;
    // mirroredWalls: WallModel[] = [];
    // normalWalls: WallModel[] = [];
    //cursor
    cursorModel!:ATriangleMeshModel;

    // overhead camera
    overheadCamera!: ACameraModel       // determine how our texture looks like
    // mirrorScreenMaterial!: AShaderMaterial[]   // material used to render virtual screen
    overheadMaterial!: AShaderMaterial
    useOverheadCamWalls!:boolean

    // Mirrored ground
    terrain!:TerrainModel
    terrainMaterial!:AShaderMaterial
    mirrorGroundMaterial!: AShaderMaterial
    mirrorGroundCamera!: ACameraModel

    // Doctor strange mode
    stangeMode!:boolean

    // treasure material
    treasureMaterial!: AShaderMaterial
    innerMaterial!: AShaderMaterial

    // Update time
    lastUpdateTime = 0

    // Custom player model
    _player!:CharacterModelInterface;
    get player():CharacterModel {return this._player as CharacterModel;}
    set player(v:CharacterModel){this._player = v;}

    // specify the number of treasures in the maze
    numTreasures:number = 3
    treasures:CharacterModel[] = []
    // (-1) treasure displayed, (0) treasure gone, (>0) time left to stay alive
    treasureShrinking:number[] = []
    numTreasureCollected = 0;

    async PreloadAssets(): Promise<void> {
        super.PreloadAssets(); 
        let appState = GetAppState();

        // Shaders and Textures for Terrain
        // TODO KAI: loading grass textures gives me run time errors
        // await this.loadTexture( "./models/icosphere/grass_texture.jpg", TEXTURES.TERRAIN)
        await this.loadTexture( "./images/terrain/soil1.jpeg", TEXTURES.TERRAIN)
        await TerrainModel.LoadShaderModel();

        // Shaders and textures for players
        await CharacterModel.LoadShaderModel();

        // Dragon model
        await this.LoadTheDragon();

        // Cat model
        await this.LoadTheCat();

        // Maze materials
        await appState.loadShaderMaterialModel("simpletexture");
        this.mazeMaterial = appState.CreateShaderMaterial("simpletexture");

        // Treasure
        // Treasure
        await this.LoadTreasures()
        this.treasureMaterial = appState.CreateShaderMaterial("rgba")
        this.treasureMaterial.setTexture("diffuse", this.getTexture('treasure1'))

        // maze wall Material
        await this.loadTexture("./images/terrain/sandstone.jpeg", TEXTURES.MAZE)
        this.mazeMaterial.setTexture("diffuse", this.getTexture(TEXTURES.MAZE))

        // Overhead Camera
        await appState.loadShaderMaterialModel("mirror")
        this.overheadMaterial = appState.CreateShaderMaterial("mirror");

        // Mirrored Ground
        this.mirrorGroundMaterial = appState.CreateShaderMaterial("mirror")

    }

    /**
     * This will add variables to the control pannel
     * @param appState
     */
    initAppState(appState:AppState){
        ABlinnPhongShaderModel.AddAppState();
        appState.addCheckboxControl(GlobalViewKey, false);
        appState.addCheckboxControl(MirroredGround, false);
        appState.addCheckboxControl(StrangeMode, false);
    }

    initCamera(...args: any[]) {
        const appState = GetAppState();

        // You can change your camera parameters here
        this.initPerspectiveCameraFOV(Math.PI/2, 1.0)

        // You can set its initial pose as well
        this.camera.setPose(NodeTransform3D.LookAt(V3(0,this.mazeHallWidth*4,this.mazeHallWidth*4), V3(0,-10,0), V3(0,-1,0)))

        // overhanging mirror screen camera
        // this.mirrorScreenCamera = ACameraModel.CreatePerspectiveFOV(Math.PI/2, 1)
        this.overheadCamera = ACameraModel.CreateOrthographic(-5,5,-5,5,
            0.1,100)
        this.overheadCamera.setPose(NodeTransform3D.LookAt(V3(0.5,0.5,6), V3(0,0,0), V3(0,1,0)))
        this.addChild(this.overheadCamera);

        // ground mirror camera
        this.mirrorGroundCamera = new ACameraModel(ACamera.CopyOf(this.camera))
        this.cameraModel.addChild(this.mirrorGroundCamera)
    }

    /**
     * Use this function to initialize the content of the scene.
     * Generally, this will involve creating instances of ANodeModel subclasses and adding them as children of the scene:
     * ```
     * let myNewModel = new MyModelClass(...);
     * this.addChild(myNewModel);
     * ```
     *
     * You may also want to add tags to your models, which provide an additional way to control how they are rendered
     * by the scene controller. See example code below.
     */
    initScene(){
        let appState = GetAppState();

        // Light source associated with the camera, needed to view textures
        this.addViewLight();

        // maze
        const mSize:number = 5;
        this.maze = new Maze(mSize);
        this.maze.addExit();
        const cent:number = -this.mazeHallWidth*mSize / 2;
        this.renderMazeWalls(this.maze, cent, cent,0, this.mazeHallWidth, appState.getState(GlobalViewKey));

        // Terrain
        this.initTerrain(TEXTURES.TERRAIN);

        //cursor
        this.cursorModel = new ATriangleMeshModel();
        this.cursorModel.visible = false;

        // Dragon
        // this.initDragon();

        // Treasure
        this.initTreasures();

        // Cat player
        this.initCatPlayer();

        // TODO Update player start to exit
        this.player.position = V3([4, 4, 0])

        // App state to change rendering on walls
        this.subscribeToAppState(GlobalViewKey, (y:boolean)=>{
            if (y) {
                this.useOverheadCamWalls = true
                this.walls.forEach(wall=>{wall.mesh.setMaterial(this.overheadMaterial)})
            }
            else {
                this.useOverheadCamWalls = false
                this.walls.forEach(wall=>{ wall.mesh.setMaterial(this.mazeMaterial)})
            }
        })

        // App state to render ground
        this.subscribeToAppState(MirroredGround, (useMirrorGround:boolean)=>{
            if (useMirrorGround){this.terrain.setMaterial(this.mirrorGroundMaterial)}
            else {this.terrain.resetTerrainMaterial()}
        })

        // app state to render doctor strange mode
        this.subscribeToAppState(StrangeMode, (useStangeMode:boolean)=>{
            this.stangeMode = useStangeMode
        })
    }

    initCatPlayer(){
        this.player = this.CreateCatModel();
        this.addChild(this.player);
    }


    //#####################################//--Loading and using the cat model (3D model with texture)--\\#####################################
    //<editor-fold desc="Loading and using the cat model (3D model with texture)">
    /**
     * First let's declare some instance attributes we will use to keep track of the cat assets.
     * Normally we would do this at the top of the class definition, but we're putting them here to associate them
     * with the rest of the cat-model-related content.
     */
    static CAT_MODEL_STRING_IDENTIFIER:string="CatModel"; // we will use this to keep track of the 3D model and texture
    catModelMaterial!:AShaderMaterial;

    /**
     * Here we are going to load a 3D cat model and corresponding cat texture.
     * @returns {Promise<void>}
     * @constructor
     */
    async LoadTheCat(){
        let appState=GetAppState();
        /**
         *
         *
         * Let's start by loading the 3D model. We will use one defined as a .glb file, which you can export from blender by
         * exporting a mesh as a gltf format. We can also provide a transform that will be applied to the model geometry
         * when it is loaded, which is useful when the model was built with inconvenient choice of default scale or
         * orientation. Finally, we will load a texture that comes with the model as well.
         */
        let catTransform = NodeTransform3D.FromPositionZUpAndScale(V3(), Vec3.UnitZ().times(1), Vec3.UnitY().times(-1), 0.005);
        await this.load3DModel("./models/gltf/cat.glb", MainSceneModel.CAT_MODEL_STRING_IDENTIFIER, catTransform);

        /**
         * Load the texture atlas. The uv coordinates on our model are specified relative to this atlas.
         */
        await this.loadTexture("./models/gltf/Cat_diffuse.jpg", MainSceneModel.CAT_MODEL_STRING_IDENTIFIER)
    }

    createTexturedSquareVerts(){
        /**
         * Create a vertex array with texture coordinates (and no normals)
         * @type {VertexArray3D}
         */
        let verts = VertexArray3D.CreateForRendering(false, true)

        /**
         * Add 4 verts with the included attributes (position and texture coords)
         */
        verts.addVertex(
            V3(-1,-1,0), // position
            undefined, // no normal
            V2(0,0) // texture coordinate
        )

        verts.addVertex(
            V3(1,-1,0), // position
            undefined, // no normal
            V2(1,0) // texture coordinate
        )

        verts.addVertex(
            V3(1,1,0), // position
            undefined, // no normal
            V2(1,1) // texture coordinate
        )

        verts.addVertex(
            V3(-1,1,0), // position
            undefined, // no normal
            V2(0,1) // texture coordinate
        )

        /**
         * Make two triangles out of the 4 verts
         */
        verts.addTriangleIndices(0,1,2);
        verts.addTriangleIndices(2,3,0);
        return verts;
    }


    initCursorModel(){
        let appState = GetAppState();
        this.cursorModel = new ATriangleMeshModel();
        let verts = this.createTexturedSquareVerts();
        this.cursorModel.setVerts(verts);

        /**
         * Let's create the material for our cursor.
         * Think of the material as an instance of a given shader that we can attach specific uniform values to and use
         * for rendering specific geometry.
         * @type {AShaderMaterial}
         */
        let cursorMaterial = appState.CreateShaderMaterial("simpletexture");

        /**
         * Setting the "diffuse" texture on our material will set the corresponding "diffuseMap" sampler2d in our shader,
         * and the "diffuseMapProvided" boolean uniform will become true.
         */
        cursorMaterial.setTexture("diffuse", this.getTexture("cursor"));
        this.cursorModel.setMaterial(cursorMaterial);

        /**
         * Add the cursor quad as a child of the camera
         */
        this.cameraModel.addChild(this.cursorModel);
    }


    /**
     * Create and return a cat model
     * @returns {LoadedCharacterModel}
     * @constructor
     */
    CreateCatModel(){
        if(!this.get3DModel(MainSceneModel.CAT_MODEL_STRING_IDENTIFIER)){
            throw new Error("You need to load the cat assets using LoadTheCat() in PreloadAssets!")
        }

        /**
         * Let's start by creating an instance of our material
         */
        let catMaterial = CharacterModel.CreateMaterial();

        /**
         * We will set the sampler2D called "xxxMap" using setTexture("xxx", aTextureInstance)
         * Here we will set the diffuse texture listed as "diffuseMap" in our shader to our texture atlas
         */
        catMaterial.setTexture("diffuse", this.getTexture(MainSceneModel.CAT_MODEL_STRING_IDENTIFIER))

        // optionally use vertex colors for your model. don't need them for the cat model (we get color from texture)
        // catMaterial.usesVertexColors=true;

        return ExampleLoadedCharacterModel.Create(
            this.get3DModel(MainSceneModel.CAT_MODEL_STRING_IDENTIFIER),
            catMaterial
        )
    }
    //</editor-fold>

    initDragon(){
        this.initDragonPlayer();
        ABlinnPhongShaderModel.attachMaterialUniformsToAppState(this.player.material)
    }

    // ###################################//- TREASURE --\\####################################
    async LoadTreasures(){

        await this.load3DModel("./models/icosphere/treasure_4.ply", 'treasure');
        await this.loadTexture("./models/materials/gold/metal_gold.jpg", 'treasure')
    }

    initTreasures(){
        // create and load texture
        let treasureMaterial = CharacterModel.CreateMaterial();
        treasureMaterial.setTexture("diffuse", this.getTexture(`treasure`))

        for (let i=0; i<this.numTreasures; i++) {
            // generate random position to place treasure
            let max_dist = Math.floor(this.maze.size/2) // max int from center for treasure location
            let pos:Vec3
            if (i===0) {pos = V3(2,0,0)}
            else {pos = V3(randInt(-1*max_dist, max_dist)*this.mazeHallWidth,randInt(-1*max_dist, max_dist)*this.mazeHallWidth,1)}

            // Create treasure node and transform
            let treasure = ExampleLoadedCharacterModel.Create(this.get3DModel(`treasure`), treasureMaterial)
            treasure.setTransform(NodeTransform3D.FromPositionZUpAndScale(pos,
                Vec3.UnitZ().times(2), Vec3.UnitY().times(-1), 0.3))

            // add to scene
            this.addChild(treasure)
            this.treasures.push(treasure)
            this.treasureShrinking.push(-1)
        }
    }
    

    //#####################################//--TERRAIN--\\#####################################
    initTerrain(texture_name?:string){
        let appState = GetAppState();
        let terrainScaleX= appState.globalScale*this.mazeHallWidth*this.maze.size;
        let terrainScaleY= appState.globalScale*this.mazeHallWidth*this.maze.size;
        let terrainTextureWidth = 256;
        let terrainTextureHeight = 256;
        let terrainTextureWrapX = 15.0;
        let terrainTextureWrapY = 15.0;

        this.terrain = TerrainModel.Create(
            this.getTexture(texture_name??TEXTURES.TERRAIN), // texture
            terrainScaleX, // scaleX
            terrainScaleY, // scaleY
            terrainTextureWidth, // number of vertices wide
            terrainTextureHeight, // number of vertices tall
            undefined, // transform for terrain, identity if left blank
            terrainTextureWrapX, // number of times texture should wrap across surface in X
            terrainTextureWrapY, // number of times texture should wrap across surface in Y
        );
        this.addChild(this.terrain);
    }

    //#####################################//--MAZE--\\#####################################
    /*
    Given a maze, create walls where needed and add them to the scene hierarchy.
     */
    renderMazeWalls(maze: Maze, offsetX: number, offsetY: number, offsetZ: number,
                    wallHeight: number, isMirror:boolean){
        const grid = maze.getGrid();


        for (let y = 0; y < grid.length; y++) {
            for (let x = 0; x < grid[y].length; x++) {
                // Skip corners (even, even) coordinates
                if (x % 2 === 0 && y % 2 === 0) {
                    continue;
                }

                if (grid[y][x]) { // If it's a wall
                    const xAligned = y % 2 === 0;
                    const wall = WallModel.CreateWall(isMirror?this.overheadMaterial:this.mazeMaterial,
                        offsetX+x,offsetY+y,offsetZ,wallHeight, 2, xAligned, isMirror)

                    this.walls.push(wall)
                    this.addChild(wall.mesh)
                }
            }
        }
    }

    //#####################################//--DRAGON--\\#####################################
    async LoadTheDragon(){
        // get dragon to face mirror
        let transformDragonOrientation = NodeTransform3D.FromPositionZY(V3(0,1,0), V3(-1,0,0), V3(0,0,1))
        transformDragonOrientation.scale = V3(1,1,1)
        await this.load3DModel("./models/ply/dragon.ply", "dragon", transformDragonOrientation);
    }

    initDragonPlayer(material?:AShaderMaterial){
        let playerMaterial =material?? CharacterModel.CreateMaterial();
        playerMaterial.usesVertexColors=true;
        this.player = ExampleLoadedCharacterModel.Create(
            this.get3DModel("dragon"),
            playerMaterial
        );
        this.addChild(this.player)
    }

    //#####################################//--MIRROR--\\#####################################
    /**
     * This will create textured quad geometry with texture coordinates where the x-axis has been flipped / mirrored
     * @param scale
     * @returns {VertexArray3D}
     */

    /**
     * A hook for our controller to call before it renders the first pass
     * @param target
     */
    prepForFirstPass(target?:ARenderTarget) {
        let M_mirror = this.terrain.getWorldTransform()
        let M_cam = this.camera.transform.getMatrix()
        let M_ndc = this.camera.getWorldToNDC()
        let M_refl = Mat4.Scale3D(V3(1,1,-1))
        let mirror = (M_mirror).times(M_refl).times(M_mirror.getInverse())
        this.mirrorGroundCamera.setTransform(M_cam.getInverse())
        this.mirrorGroundCamera.setProjection(M_ndc.times(mirror))
        this.mirrorGroundMaterial.setTexture("input", target?target.targetTexture:undefined);
    }

    prepForSecondPass(target?:ARenderTarget) {
        // set the material of the maze walls to some texture
        this.overheadMaterial.setTexture("input", this.getTexture(TEXTURES.MAZE))
    }


    /**
     * A hook for our controller to call before it renders the second pass.
     * @param target
     */
    prepForFinalPass(target:ARenderTarget){
            // For each wall render content of mirror camera to mirror mesh
            this.overheadMaterial.setTexture("input", target.targetTexture)

    }

    onClick(event:AInteractionEvent){
        console.log(event);
        let appState = GetAppState();
    }


    isCollided(box1: BoundingBox3D , box2: BoundingBox3D) {
        if (box1.center !== undefined && box2.center !== undefined) {
            let x1_min = box1.center.x - box1.localWidth / 2;
            let y1_min = box1.center.y - box1.localHeight / 2;
            let z1_min = box1.center.z - box1.localDepth / 2;

            let x1_max = box1.center.x + box1.localWidth / 2;
            let y1_max = box1.center.y + box1.localHeight / 2;
            let z1_max = box1.center.z + box1.localDepth / 2;

            let x2_min = box2.center.x - box2.localWidth / 2;
            let y2_min = box2.center.y - box2.localHeight / 2;
            let z2_min = box2.center.z - box2.localDepth / 2;

            let x2_max = box2.center.x + box2.localWidth / 2;
            let y2_max = box2.center.y + box2.localHeight / 2;
            let z2_max = box2.center.z + box2.localDepth / 2;

            if (x1_max !== undefined && x1_min !== undefined && x2_max !== undefined && x2_min !== undefined && y1_max !== undefined && y1_min !== undefined && y2_max !== undefined && y2_min !== undefined && z1_max !== undefined && z1_min !== undefined && z2_max !== undefined && z2_min !== undefined) {
                return x1_min <= x2_max && x1_max >= x2_min && y1_max >= y2_min && y1_min <= y2_max && z1_max >= z2_min && z1_min <= z2_max
            }
        }

        return false
    }

    updateShrinkingTreasure(){
        let shrink = new Mat4(
            0.5,0,0,0,
            0,0.5,0,0,
            0,0,0.5,0,
            0,0,0,1)
        for (let i =0; i<this.treasures.length; i++){
            if (this.treasureShrinking[i]>0){
                this.treasures[i].transform.scale = shrink.times(this.treasures[i].transform.scale.Vec3DH).Point3D
                this.treasureShrinking[i] --
            }
            if (this.treasureShrinking[i]==0){this.treasures[i].visible = false}
        }
    }

    allTreasureTaken(){ return (this.numTreasures === this.numTreasureCollected)}

    /**
     * Update the model with time here.
     * If no t is provided, use the model's time.
     * If t is provided, use that time.
     * You can decide whether to couple the controller's clock and the model's. It's usually good practice to have the model run on a separate clock.
     * @param t
     */
    timeUpdate(t?: number):void;
    timeUpdate(...args:any[])
    {
        let t = this.clock.time;

        const deltaTime = t - (this.lastUpdateTime || t);
        this.lastUpdateTime = t;

        if(args != undefined && args.length>0){
            t = args[0];
        }


        /**
         * If you want to update the react GUI components
         */
        GetAppState().updateComponents();

        // overhead camera
        let r = 5
        let pos_t = V3(Math.sin(t/10)*r, Math.cos(t/10)*r, 6)
        let look_at_t = V3(0,0,0)

        // calculate up vector that is perpendicular to position to look at direction vector
        let target_t = look_at_t.minus(pos_t)
        let k = -1 * (target_t.dot(target_t)) / (V3(0,0,1).dot(target_t))
        let up_t = pos_t.plus(V3(0,0,k))

        this.overheadCamera.setPose(NodeTransform3D.LookAt(pos_t, look_at_t, up_t))

        // Check for wall collision
        for (const wall of this.walls) {
            let box_cat = this.player.getBounds3D()
            let box_wall = wall.mesh.getBounds3D()

            if (this.isCollided(box_cat, box_wall)) {
                console.log("hit wall")

                // If collided, move player

                /**
                 * Rounds value x to either a or b, where a < b
                 */
                var round_to = (x: number, a: number, b: number) => {
                    let m = (a + b) / 2
                    if (x <= m) {
                        return a
                    } else {
                        return b
                    }
                }

                if (box_wall.center !== undefined && box_cat.center !== undefined) {
                    let cat_x_min = box_cat.center.x - box_cat.localWidth / 2;
                    let cat_y_min = box_cat.center.y - box_cat.localHeight / 2;
                    let cat_z_min = box_cat.center.z - box_cat.localDepth / 2;

                    let cat_x_max = box_cat.center.x + box_cat.localWidth / 2;
                    let cat_y_max = box_cat.center.y + box_cat.localHeight / 2;
                    let cat_z_max = box_cat.center.z + box_cat.localDepth / 2;

                    let box_x_min = box_wall.center.x - box_wall.localWidth / 2;
                    let box_y_min = box_wall.center.y - box_wall.localHeight / 2;
                    let box_z_min = box_wall.center.z - box_wall.localDepth / 2;

                    let box_x_max = box_wall.center.x + box_wall.localWidth / 2;
                    let box_y_max = box_wall.center.y + box_wall.localHeight / 2;
                    let box_z_max = box_wall.center.z + box_wall.localDepth / 2;

                    let x_direction = round_to(this.player.position.x, box_x_min, box_x_max) === box_x_min ? -1 : 1
                    let y_direction = round_to(this.player.position.y, box_y_min, box_y_max) === box_y_min ? -1 : 1

                    if (cat_x_min <= box_x_max && cat_x_max >= box_x_min) {
                        this.player.position.x += 0.1 * x_direction
                    }

                    if (cat_y_max >= box_y_min && cat_y_min <= box_y_max) {
                        this.player.position.y += 0.1 * y_direction
                    }
                }
            }
        }

        // Check for treasure collision
        for (const treasure of this.treasures) {
            let box_cat = this.player.getBounds3D()
            let box_treasure = treasure.getBounds3D()
            let treasureIndex = this.treasures.indexOf(treasure)
            if (this.isCollided(box_cat, box_treasure) && (this.treasureShrinking[treasureIndex]<=0 )) {
                // start shrinking the treasure
                this.treasureShrinking[treasureIndex] = 10
                // increase count of collected treasure
                this.numTreasureCollected ++
            }
        }

        this.updateShrinkingTreasure()
    }
};
